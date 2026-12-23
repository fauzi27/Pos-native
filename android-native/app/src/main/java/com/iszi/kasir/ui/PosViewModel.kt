package com.iszi.kasir.ui

import android.app.Application
import android.content.Context
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.iszi.kasir.data.CartLine
import com.iszi.kasir.data.PosRepository
import com.iszi.kasir.data.PosSnapshot
import com.iszi.kasir.data.PaymentMethod
import com.iszi.kasir.data.ProductEntity
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import java.util.UUID

data class PosUiState(
    val snapshot: PosSnapshot = PosSnapshot(),
    val signedIn: Boolean = false,
    val loading: Boolean = true,
)

class PosViewModel(application: Application) : AndroidViewModel(application) {
    private val repository = PosRepository(application)
    private val signedIn = MutableStateFlow(false)
    private val loading = MutableStateFlow(true)
    private val preferences = application.getSharedPreferences("iszi-preferences", Context.MODE_PRIVATE)
    private val _darkMode = MutableStateFlow(preferences.getBoolean("dark-mode", false))
    val darkMode: StateFlow<Boolean> = _darkMode
    private val _message = MutableStateFlow<String?>(null)
    val message: StateFlow<String?> = _message

    val state: StateFlow<PosUiState> = combine(
        repository.snapshot,
        signedIn,
        loading,
    ) { snapshot, isSignedIn, isLoading ->
        PosUiState(snapshot, isSignedIn, isLoading)
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), PosUiState())

    init {
        viewModelScope.launch {
            runCatching { repository.initialize() }
                .onSuccess { signedIn.value = repository.signedIn() }
                .onFailure { _message.value = "Gagal membuka penyimpanan: ${it.message}" }
            loading.value = false
        }
    }

    fun login(email: String, password: String, ownerName: String?, shopName: String?) {
        viewModelScope.launch {
            runCatching {
                if (ownerName != null && shopName != null) {
                    repository.register(ownerName, shopName, email, password)
                } else {
                    repository.login(email, password)
                }
            }.onSuccess {
                signedIn.value = true
                _message.value = "Berhasil masuk. Data tersimpan di perangkat ini."
            }.onFailure {
                _message.value = it.message ?: "Tidak dapat masuk."
            }
        }
    }

    fun logout() {
        repository.signOut()
        signedIn.value = false
    }

    fun setDarkMode(enabled: Boolean) {
        preferences.edit().putBoolean("dark-mode", enabled).apply()
        _darkMode.value = enabled
    }

    fun saveProfile(name: String, address: String) {
        viewModelScope.launch {
            runCatching { repository.saveProfile(name, address) }
                .onSuccess { _message.value = "Profil usaha diperbarui." }
                .onFailure { _message.value = it.message ?: "Gagal menyimpan profil." }
        }
    }

    fun saveProduct(
        id: String?,
        name: String,
        category: String,
        price: Long,
        stock: Int,
    ) {
        viewModelScope.launch {
            val current = state.value.snapshot.products.firstOrNull { it.id == id }
            val product = ProductEntity(
                id = id ?: UUID.randomUUID().toString(),
                name = name.trim(),
                category = category.trim(),
                price = price,
                stock = stock,
                favorite = current?.favorite ?: false,
            )
            runCatching { repository.saveProduct(product) }
                .onSuccess { _message.value = "Produk tersimpan." }
                .onFailure { _message.value = it.message ?: "Gagal menyimpan produk." }
        }
    }

    fun deleteProduct(id: String) {
        viewModelScope.launch {
            runCatching { repository.deleteProduct(id) }
                .onSuccess { _message.value = "Produk dihapus." }
                .onFailure { _message.value = it.message ?: "Gagal menghapus produk." }
        }
    }

    fun checkout(
        cart: List<CartLine>,
        buyer: String,
        method: PaymentMethod,
        received: Long,
    ) {
        viewModelScope.launch {
            runCatching { repository.checkout(cart, buyer, method, received) }
                .onSuccess { _message.value = "Transaksi berhasil disimpan." }
                .onFailure { _message.value = it.message ?: "Transaksi gagal disimpan." }
        }
    }

    fun deleteTransaction(id: String) {
        viewModelScope.launch {
            runCatching { repository.deleteTransaction(id) }
                .onSuccess { _message.value = "Transaksi dihapus." }
                .onFailure { _message.value = it.message ?: "Gagal menghapus transaksi." }
        }
    }

    fun addStaff(name: String, username: String, role: String) {
        viewModelScope.launch {
            runCatching { repository.addStaff(name, username, role) }
                .onSuccess { _message.value = "Karyawan ditambahkan." }
                .onFailure { _message.value = it.message ?: "Gagal menambahkan karyawan." }
        }
    }

    fun consumeMessage() {
        _message.value = null
    }
}
