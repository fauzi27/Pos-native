package com.iszi.kasir.data

import android.content.Context
import android.util.Base64
import androidx.room.withTransaction
import com.google.gson.Gson
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.flatMapLatest
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.security.MessageDigest
import java.security.SecureRandom
import java.util.UUID
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.PBEKeySpec

class PosRepository(context: Context) {
    private val appContext = context.applicationContext
    private val database = androidx.room.Room.databaseBuilder(
        appContext,
        PosDatabase::class.java,
        PosDatabase.FILE_NAME,
    ).build()
    private val dao = database.posDao()
    private val sessionPrefs = appContext.getSharedPreferences("iszi-session", Context.MODE_PRIVATE)
    private val gson = Gson()
    private val activeOwner = MutableStateFlow(sessionPrefs.getString("email", "").orEmpty())

    @OptIn(ExperimentalCoroutinesApi::class)
    val snapshot: Flow<PosSnapshot> = activeOwner.flatMapLatest { ownerEmail ->
        combine(
            dao.observeProducts(ownerEmail),
            dao.observeCategories(ownerEmail),
            dao.observeTransactions(ownerEmail),
            dao.observeProfile(ownerEmail),
            dao.observeStaff(ownerEmail),
        ) { products, categories, transactions, profile, staff ->
            PosSnapshot(
                products = products,
                categories = categories,
                transactions = transactions,
                profile = profile ?: ShopProfileEntity(ownerEmail = ownerEmail),
                staff = staff,
            )
        }
    }

    suspend fun initialize() {
        val ownerEmail = sessionPrefs.getString("email", "").orEmpty()
        activeOwner.value = ownerEmail
        if (ownerEmail.isNotBlank()) ensureDefaultData(ownerEmail)
    }

    suspend fun register(ownerName: String, shopName: String, emailInput: String, password: String) {
        val name = ownerName.trim()
        val email = emailInput.trim().lowercase()
        require(name.isNotEmpty()) { "Nama pemilik wajib diisi." }
        require(shopName.trim().isNotEmpty()) { "Nama usaha wajib diisi." }
        require(email.contains('@')) { "Format email tidak valid." }
        require(password.length >= 8) { "Kata sandi minimal 8 karakter." }
        require(dao.account(email) == null) { "Email sudah terdaftar di perangkat ini." }

        val salt = ByteArray(16).also { SecureRandom().nextBytes(it) }
        val passwordHash = withContext(Dispatchers.Default) { hashPassword(password, salt) }
        val account = LocalAccountEntity(
            email = email,
            ownerName = name,
            passwordSalt = Base64.encodeToString(salt, Base64.NO_WRAP),
            passwordHash = passwordHash,
        )
        database.withTransaction {
            dao.saveAccount(account)
            dao.saveProfile(ShopProfileEntity(ownerEmail = email, name = shopName.trim()))
        }
        sessionPrefs.edit().putString("email", email).apply()
        activeOwner.value = email
        ensureDefaultData(email)
    }

    suspend fun login(emailInput: String, password: String) {
        val email = emailInput.trim().lowercase()
        val account = dao.account(email) ?: error("Akun tidak ditemukan di perangkat ini.")
        val salt = Base64.decode(account.passwordSalt, Base64.NO_WRAP)
        val candidate = withContext(Dispatchers.Default) { hashPassword(password, salt) }
        val valid = MessageDigest.isEqual(
            Base64.decode(account.passwordHash, Base64.NO_WRAP),
            Base64.decode(candidate, Base64.NO_WRAP),
        )
        require(valid) { "Kata sandi salah." }
        sessionPrefs.edit().putString("email", account.email).apply()
        activeOwner.value = account.email
        ensureDefaultData(account.email)
    }

    fun signedIn(): Boolean = sessionPrefs.contains("email")

    fun signOut() {
        sessionPrefs.edit().remove("email").apply()
        activeOwner.value = ""
    }

    suspend fun saveProfile(name: String, address: String) {
        require(name.trim().isNotEmpty()) { "Nama usaha wajib diisi." }
        val ownerEmail = requireOwner()
        val current = dao.observeProfileOnce(ownerEmail)
            ?: ShopProfileEntity(ownerEmail = ownerEmail)
        dao.saveProfile(
            current.copy(
                name = name.trim(),
                address = address.trim().ifEmpty { "Indonesia" },
            ),
        )
    }

    suspend fun saveProduct(product: ProductEntity) {
        require(product.name.isNotBlank()) { "Nama produk wajib diisi." }
        require(product.price >= 0) { "Harga tidak boleh negatif." }
        require(product.category.isNotBlank()) { "Kategori wajib diisi." }
        val ownerEmail = requireOwner()
        dao.saveProduct(product.copy(ownerEmail = ownerEmail))
        dao.saveCategory(
            CategoryEntity(
                id = "$ownerEmail::${product.category.trim().lowercase()}",
                name = product.category.trim(),
                ownerEmail = ownerEmail,
            ),
        )
    }

    suspend fun deleteProduct(id: String) = dao.deleteProduct(id, requireOwner())

    suspend fun addStaff(name: String, username: String, role: String) {
        val cleanName = name.trim()
        val cleanUsername = username.trim().lowercase().replace("\\s+".toRegex(), "")
        require(cleanName.isNotEmpty() && cleanUsername.isNotEmpty()) {
            "Nama dan ID karyawan wajib diisi."
        }
        require(role in setOf("kasir", "admin")) { "Peran karyawan tidak valid." }
        dao.saveStaff(
            StaffEntity(
                id = UUID.randomUUID().toString(),
                name = cleanName,
                username = cleanUsername,
                role = role,
                ownerEmail = requireOwner(),
            ),
        )
    }

    suspend fun checkout(
        cart: List<CartLine>,
        buyer: String,
        method: PaymentMethod,
        received: Long,
    ): TransactionEntity {
        require(cart.isNotEmpty()) { "Keranjang masih kosong." }
        val ownerEmail = requireOwner()
        val total = cart.sumOf { it.price.coerceAtLeast(0) * it.quantity.coerceAtLeast(0) }
        val payment = com.iszi.kasir.domain.calculatePayment(total, method, received)
        val transaction = TransactionEntity(
            id = UUID.randomUUID().toString(),
            buyer = buyer.trim().ifEmpty { "Pelanggan" },
            itemsJson = gson.toJson(cart),
            total = total,
            method = payment.method.name,
            paid = payment.paid,
            change = payment.change,
            remaining = payment.remaining,
            timestamp = System.currentTimeMillis(),
            ownerEmail = ownerEmail,
        )
        database.withTransaction {
            cart.filter { it.productId.isNotBlank() }.forEach { line ->
                dao.decrementStock(
                    productId = line.productId,
                    ownerEmail = ownerEmail,
                    quantity = line.quantity.coerceAtLeast(0),
                )
            }
            dao.saveTransaction(transaction)
        }
        return transaction
    }

    suspend fun deleteTransaction(id: String) = dao.deleteTransaction(id, requireOwner())

    private suspend fun ensureDefaultData(ownerEmail: String) {
        val marker = "seeded:$ownerEmail"
        if (sessionPrefs.getBoolean(marker, false)) return

        database.withTransaction {
            if (dao.observeProfileOnce(ownerEmail) == null) {
                dao.saveProfile(ShopProfileEntity(ownerEmail = ownerEmail))
            }
            if (dao.productCount(ownerEmail) == 0) {
                dao.saveCategories(
                    listOf(
                        CategoryEntity("$ownerEmail::makanan", "Makanan", ownerEmail),
                        CategoryEntity("$ownerEmail::minuman", "Minuman", ownerEmail),
                        CategoryEntity("$ownerEmail::camilan", "Camilan", ownerEmail),
                    ),
                )
                dao.saveProducts(
                    listOf(
                        ProductEntity("$ownerEmail::sample-nasi", "Nasi Goreng Spesial", "Makanan", 18000, 50, true, ownerEmail),
                        ProductEntity("$ownerEmail::sample-mie", "Mie Goreng", "Makanan", 15000, 50, ownerEmail = ownerEmail),
                        ProductEntity("$ownerEmail::sample-kopi", "Kopi Susu Gula Aren", "Minuman", 12000, 40, true, ownerEmail),
                        ProductEntity("$ownerEmail::sample-teh", "Es Teh Manis", "Minuman", 5000, 100, ownerEmail = ownerEmail),
                        ProductEntity("$ownerEmail::sample-kentang", "Kentang Goreng", "Camilan", 10000, 30, ownerEmail = ownerEmail),
                    ),
                )
            }
        }
        sessionPrefs.edit().putBoolean(marker, true).apply()
    }

    private fun requireOwner(): String = activeOwner.value.also {
        require(it.isNotBlank()) { "Sesi akun tidak aktif." }
    }

    private fun hashPassword(password: String, salt: ByteArray): String {
        val spec = PBEKeySpec(password.toCharArray(), salt, 210_000, 256)
        return try {
            Base64.encodeToString(
                SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256")
                    .generateSecret(spec)
                    .encoded,
                Base64.NO_WRAP,
            )
        } finally {
            spec.clearPassword()
        }
    }
}
