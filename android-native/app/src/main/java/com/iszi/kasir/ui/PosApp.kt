package com.iszi.kasir.ui

import android.content.Intent
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.iszi.kasir.data.CartLine
import com.iszi.kasir.data.PaymentMethod
import com.iszi.kasir.data.PosSnapshot
import com.iszi.kasir.data.ProductEntity
import com.iszi.kasir.data.TransactionEntity
import com.iszi.kasir.domain.calculatePayment
import com.iszi.kasir.domain.calculateReport
import com.iszi.kasir.domain.filterProducts
import com.iszi.kasir.domain.receiptText
import com.iszi.kasir.domain.rupiah
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

private enum class PosTab(val label: String) {
    HOME("Beranda"),
    CASHIER("Kasir"),
    PRODUCTS("Produk"),
    HISTORY("Transaksi"),
    REPORTS("Laporan"),
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun PosApp(model: PosViewModel) {
    val state by model.state.collectAsStateWithLifecycle()
    val message by model.message.collectAsStateWithLifecycle()
    val darkMode by model.darkMode.collectAsStateWithLifecycle()
    val snackbar = remember { SnackbarHostState() }
    val context = LocalContext.current
    var selectedTab by remember { mutableStateOf(PosTab.HOME) }
    var showSettings by remember { mutableStateOf(false) }
    val cart = remember { mutableStateListOf<CartLine>() }
    var buyer by remember { mutableStateOf("") }
    var checkoutOpen by remember { mutableStateOf(false) }
    var productEditor by remember { mutableStateOf<ProductEntity?>(null) }
    var showNewProduct by remember { mutableStateOf(false) }
    var deletingTransaction by remember { mutableStateOf<TransactionEntity?>(null) }

    LaunchedEffect(message) {
        if (message != null) {
            snackbar.showSnackbar(message!!)
            model.consumeMessage()
        }
    }

    if (state.loading) {
        Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
            CircularProgressIndicator()
        }
        return
    }

    if (!state.signedIn) {
        LoginScreen(onLogin = model::login)
        return
    }

    val profile = state.snapshot.profile
    Scaffold(
        snackbarHost = { SnackbarHost(snackbar) },
        topBar = {
            TopAppBar(
                title = {
                    Column {
                        Text(
                            if (showSettings) "Pengaturan" else selectedTab.label,
                            style = MaterialTheme.typography.titleLarge,
                            fontWeight = FontWeight.Bold,
                        )
                        if (!showSettings) {
                            Text(profile.name, style = MaterialTheme.typography.labelMedium)
                        }
                    }
                },
                actions = {
                    TextButton(onClick = { showSettings = !showSettings }) {
                        Text(if (showSettings) "Tutup" else "Setelan")
                    }
                },
            )
        },
        bottomBar = {
            if (!showSettings) {
                NavigationBar {
                    PosTab.entries.forEach { tab ->
                        NavigationBarItem(
                            selected = selectedTab == tab,
                            onClick = { selectedTab = tab },
                            icon = {
                                Text(
                                    when (tab) {
                                        PosTab.HOME -> "⌂"
                                        PosTab.CASHIER -> "+"
                                        PosTab.PRODUCTS -> "▦"
                                        PosTab.HISTORY -> "↻"
                                        PosTab.REPORTS -> "▤"
                                    },
                                )
                            },
                            label = { Text(tab.label) },
                        )
                    }
                }
            }
        },
    ) { padding ->
        if (showSettings) {
            SettingsScreen(
                snapshot = state.snapshot,
                darkMode = darkMode,
                onDarkModeChange = model::setDarkMode,
                onSaveProfile = model::saveProfile,
                onAddStaff = model::addStaff,
                onLogout = model::logout,
                modifier = Modifier.padding(padding),
            )
        } else {
            when (selectedTab) {
                PosTab.HOME -> HomeScreen(
                    snapshot = state.snapshot,
                    onNavigate = { selectedTab = it },
                    modifier = Modifier.padding(padding),
                )
                PosTab.CASHIER -> CashierScreen(
                    snapshot = state.snapshot,
                    cart = cart,
                    buyer = buyer,
                    onBuyerChange = { buyer = it },
                    onAdd = { product ->
                        val existing = cart.indexOfFirst { it.productId == product.id }
                        if (existing < 0) cart.add(CartLine(product.id, product.name, product.price, 1))
                        else cart[existing] = cart[existing].copy(quantity = cart[existing].quantity + 1)
                    },
                    onQuantity = { index, delta ->
                        if (index in cart.indices) {
                            val next = cart[index].quantity + delta
                            if (next <= 0) cart.removeAt(index)
                            else cart[index] = cart[index].copy(quantity = next)
                        }
                    },
                    onCheckout = { checkoutOpen = true },
                    modifier = Modifier.padding(padding),
                )
                PosTab.PRODUCTS -> ProductsScreen(
                    snapshot = state.snapshot,
                    onAdd = { showNewProduct = true },
                    onEdit = { productEditor = it },
                    onDelete = model::deleteProduct,
                    modifier = Modifier.padding(padding),
                )
                PosTab.HISTORY -> HistoryScreen(
                    transactions = state.snapshot.transactions,
                    onShare = { transaction ->
                        shareText(
                            context,
                            receiptText(transaction, profile.name),
                            "Struk ${transaction.buyer}",
                        )
                    },
                    onDelete = { deletingTransaction = it },
                    modifier = Modifier.padding(padding),
                )
                PosTab.REPORTS -> ReportsScreen(
                    snapshot = state.snapshot,
                    onExport = {
                        val csv = buildString {
                            appendLine("Tanggal,Pelanggan,Metode,Total,Sisa Hutang")
                            state.snapshot.transactions.forEach { transaction ->
                                val date = SimpleDateFormat(
                                    "yyyy-MM-dd HH:mm:ss",
                                    Locale("id", "ID"),
                                ).format(Date(transaction.timestamp))
                                appendLine(
                                    "$date," +
                                        "\"${transaction.buyer.replace("\"", "\"\"")}\"," +
                                        "${transaction.method},${transaction.total},${transaction.remaining}",
                                )
                            }
                        }
                        shareText(context, csv, "Laporan transaksi ISZI")
                    },
                    modifier = Modifier.padding(padding),
                )
            }
        }
    }

    if (checkoutOpen) {
        CheckoutDialog(
            cart = cart,
            buyer = buyer,
            onDismiss = { checkoutOpen = false },
            onConfirm = { method, received ->
                model.checkout(cart.toList(), buyer, method, received)
                cart.clear()
                buyer = ""
                checkoutOpen = false
            },
        )
    }

    if (showNewProduct || productEditor != null) {
        ProductDialog(
            product = productEditor,
            categories = state.snapshot.categories.map { it.name },
            onDismiss = {
                showNewProduct = false
                productEditor = null
            },
            onSave = { id, name, category, price, stock ->
                model.saveProduct(id, name, category, price, stock)
                showNewProduct = false
                productEditor = null
            },
        )
    }

    deletingTransaction?.let { transaction ->
        AlertDialog(
            onDismissRequest = { deletingTransaction = null },
            title = { Text("Hapus transaksi?") },
            text = { Text("Transaksi ${transaction.buyer} akan dihapus dari perangkat.") },
            confirmButton = {
                TextButton(onClick = {
                    model.deleteTransaction(transaction.id)
                    deletingTransaction = null
                }) { Text("Hapus") }
            },
            dismissButton = {
                TextButton(onClick = { deletingTransaction = null }) { Text("Batal") }
            },
        )
    }
}

@Composable
private fun LoginScreen(onLogin: (String, String, String?, String?) -> Unit) {
    var registering by remember { mutableStateOf(false) }
    var owner by remember { mutableStateOf("") }
    var shop by remember { mutableStateOf("") }
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .padding(24.dp),
        contentAlignment = Alignment.Center,
    ) {
        Card(
            modifier = Modifier.fillMaxWidth(),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        ) {
            Column(
                modifier = Modifier.padding(24.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp),
            ) {
                Text("ISZI", style = MaterialTheme.typography.headlineLarge, fontWeight = FontWeight.Black)
                Text(
                    "Kasir sederhana untuk usaha yang terus tumbuh.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.secondary,
                )
                if (registering) {
                    OutlinedTextField(owner, { owner = it }, label = { Text("Nama pemilik") }, modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(shop, { shop = it }, label = { Text("Nama usaha") }, modifier = Modifier.fillMaxWidth())
                }
                OutlinedTextField(email, { email = it }, label = { Text("Email") }, modifier = Modifier.fillMaxWidth())
                OutlinedTextField(
                    password,
                    { password = it },
                    label = { Text("Kata sandi (min. 8 karakter)") },
                    visualTransformation = PasswordVisualTransformation(),
                    modifier = Modifier.fillMaxWidth(),
                )
                Button(
                    onClick = {
                        onLogin(
                            email,
                            password,
                            if (registering) owner else null,
                            if (registering) shop else null,
                        )
                    },
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Text(if (registering) "Buat akun lokal" else "Masuk")
                }
                TextButton(
                    onClick = { registering = !registering },
                    modifier = Modifier.align(Alignment.CenterHorizontally),
                ) {
                    Text(if (registering) "Sudah punya akun? Masuk" else "Buat akun lokal baru")
                }
                Text(
                    "Mode lokal: data disimpan di perangkat ini.",
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.secondary,
                )
            }
        }
    }
}

@Composable
private fun HomeScreen(
    snapshot: PosSnapshot,
    onNavigate: (PosTab) -> Unit,
    modifier: Modifier = Modifier,
) {
    val totals = calculateReport(snapshot.transactions)
    Column(
        modifier = modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        Card(
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.primaryContainer),
            modifier = Modifier.fillMaxWidth(),
        ) {
            Column(Modifier.padding(20.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text("Ringkasan usaha", style = MaterialTheme.typography.titleMedium)
                Text(
                    rupiah(totals.gross),
                    style = MaterialTheme.typography.headlineMedium,
                    fontWeight = FontWeight.Bold,
                )
                Text("${totals.count} transaksi tercatat", style = MaterialTheme.typography.bodyMedium)
            }
        }
        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            MetricCard("Tunai", rupiah(totals.cash), Modifier.weight(1f))
            MetricCard("QRIS", rupiah(totals.qris), Modifier.weight(1f))
        }
        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            MetricCard("Piutang", rupiah(totals.debt), Modifier.weight(1f))
            MetricCard("Produk", snapshot.products.size.toString(), Modifier.weight(1f))
        }
        Text("Akses cepat", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
        Button(onClick = { onNavigate(PosTab.CASHIER) }, modifier = Modifier.fillMaxWidth()) {
            Text("Buka kasir")
        }
        OutlinedButton(onClick = { onNavigate(PosTab.PRODUCTS) }, modifier = Modifier.fillMaxWidth()) {
            Text("Kelola produk")
        }
        Text("Produk terlaris", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
        snapshot.products.take(3).forEach { product ->
            Row(
                Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
            ) {
                Text(product.name)
                Text("${product.stock} stok", color = MaterialTheme.colorScheme.secondary)
            }
        }
    }
}

@Composable
private fun MetricCard(label: String, value: String, modifier: Modifier = Modifier) {
    Card(modifier = modifier) {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Text(label, style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.secondary)
            Text(value, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
        }
    }
}

@Composable
private fun CashierScreen(
    snapshot: PosSnapshot,
    cart: List<CartLine>,
    buyer: String,
    onBuyerChange: (String) -> Unit,
    onAdd: (ProductEntity) -> Unit,
    onQuantity: (Int, Int) -> Unit,
    onCheckout: () -> Unit,
    modifier: Modifier = Modifier,
) {
    var search by remember { mutableStateOf("") }
    var category by remember { mutableStateOf("Semua") }
    val categories = listOf("Semua") + snapshot.categories.map { it.name }
    val products = filterProducts(snapshot.products, category, search)
    val total = cart.sumOf { it.price * it.quantity }

    Column(modifier.fillMaxSize().padding(horizontal = 16.dp)) {
        Spacer(Modifier.height(8.dp))
        OutlinedTextField(
            value = search,
            onValueChange = { search = it },
            label = { Text("Cari produk") },
            modifier = Modifier.fillMaxWidth(),
            singleLine = true,
        )
        androidx.compose.foundation.lazy.LazyRow(
            contentPadding = PaddingValues(vertical = 10.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            items(categories) { item ->
                FilterChip(
                    selected = item == category,
                    onClick = { category = item },
                    label = { Text(item) },
                )
            }
        }
        LazyColumn(
            modifier = Modifier.weight(1f),
            contentPadding = PaddingValues(bottom = 12.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            items(products, key = { it.id }) { product ->
                Card(onClick = { onAdd(product) }, modifier = Modifier.fillMaxWidth()) {
                    Row(
                        Modifier.padding(14.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween,
                    ) {
                        Column(Modifier.weight(1f)) {
                            Text(product.name, fontWeight = FontWeight.SemiBold)
                            Text(
                                "${product.category}  •  Stok ${product.stock}",
                                style = MaterialTheme.typography.labelMedium,
                                color = MaterialTheme.colorScheme.secondary,
                            )
                        }
                        Column(horizontalAlignment = Alignment.End) {
                            Text(rupiah(product.price), fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.primary)
                            Text("Tambah", style = MaterialTheme.typography.labelSmall)
                        }
                    }
                }
            }
        }
        if (cart.isNotEmpty()) {
            Card(Modifier.fillMaxWidth().padding(bottom = 10.dp)) {
                Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = buyer,
                        onValueChange = onBuyerChange,
                        label = { Text("Nama pelanggan (opsional)") },
                        modifier = Modifier.fillMaxWidth(),
                        singleLine = true,
                    )
                    cart.forEachIndexed { index, line ->
                        Row(
                            Modifier.fillMaxWidth(),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween,
                        ) {
                            Text("${line.name} x${line.quantity}", modifier = Modifier.weight(1f))
                            Text(rupiah(line.price * line.quantity))
                            TextButton(onClick = { onQuantity(index, -1) }) { Text("−") }
                            TextButton(onClick = { onQuantity(index, 1) }) { Text("+") }
                        }
                    }
                    Row(
                        Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween,
                    ) {
                        Column {
                            Text("Total", style = MaterialTheme.typography.labelMedium)
                            Text(rupiah(total), fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleLarge)
                        }
                        Button(onClick = onCheckout) { Text("Bayar") }
                    }
                }
            }
        }
    }
}

@Composable
private fun ProductsScreen(
    snapshot: PosSnapshot,
    onAdd: () -> Unit,
    onEdit: (ProductEntity) -> Unit,
    onDelete: (String) -> Unit,
    modifier: Modifier = Modifier,
) {
    Column(modifier.fillMaxSize().padding(16.dp)) {
        Button(onClick = onAdd, modifier = Modifier.fillMaxWidth()) { Text("Tambah produk") }
        Spacer(Modifier.height(12.dp))
        LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            items(snapshot.products, key = { it.id }) { product ->
                Card(Modifier.fillMaxWidth()) {
                    Row(
                        Modifier.padding(14.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Column(Modifier.weight(1f)) {
                            Text(product.name, fontWeight = FontWeight.SemiBold)
                            Text("${product.category} • ${rupiah(product.price)}")
                            Text("Stok ${product.stock}", color = MaterialTheme.colorScheme.secondary)
                        }
                        TextButton(onClick = { onEdit(product) }) { Text("Edit") }
                        TextButton(onClick = { onDelete(product.id) }) { Text("Hapus") }
                    }
                }
            }
        }
    }
}

@Composable
private fun HistoryScreen(
    transactions: List<TransactionEntity>,
    onShare: (TransactionEntity) -> Unit,
    onDelete: (TransactionEntity) -> Unit,
    modifier: Modifier = Modifier,
) {
    if (transactions.isEmpty()) {
        EmptyState("Belum ada transaksi.", modifier)
        return
    }
    LazyColumn(
        modifier = modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        items(transactions, key = { it.id }) { transaction ->
            Card(Modifier.fillMaxWidth()) {
                Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text(transaction.buyer, fontWeight = FontWeight.Bold)
                        Text(rupiah(transaction.total), fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.primary)
                    }
                    Text(
                        "${SimpleDateFormat("dd MMM yyyy, HH:mm", Locale("id", "ID")).format(Date(transaction.timestamp))} • ${transaction.method}",
                        style = MaterialTheme.typography.bodySmall,
                    )
                    if (transaction.remaining > 0) {
                        Text("Sisa hutang ${rupiah(transaction.remaining)}", color = MaterialTheme.colorScheme.error)
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedButton(onClick = { onShare(transaction) }) { Text("Bagikan struk") }
                        TextButton(onClick = { onDelete(transaction) }) { Text("Hapus") }
                    }
                }
            }
        }
    }
}

@Composable
private fun ReportsScreen(
    snapshot: PosSnapshot,
    onExport: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val report = calculateReport(snapshot.transactions)
    Column(
        modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Text("Ringkasan semua transaksi", style = MaterialTheme.typography.titleMedium)
        MetricCard("Penjualan kotor", rupiah(report.gross), Modifier.fillMaxWidth())
        MetricCard("Tunai", rupiah(report.cash), Modifier.fillMaxWidth())
        MetricCard("QRIS", rupiah(report.qris), Modifier.fillMaxWidth())
        MetricCard("Piutang tersisa", rupiah(report.debt), Modifier.fillMaxWidth())
        MetricCard("Jumlah transaksi", report.count.toString(), Modifier.fillMaxWidth())
        Button(onClick = onExport, modifier = Modifier.fillMaxWidth()) { Text("Ekspor CSV") }
    }
}

@Composable
private fun SettingsScreen(
    snapshot: PosSnapshot,
    darkMode: Boolean,
    onDarkModeChange: (Boolean) -> Unit,
    onSaveProfile: (String, String) -> Unit,
    onAddStaff: (String, String, String) -> Unit,
    onLogout: () -> Unit,
    modifier: Modifier = Modifier,
) {
    var name by remember(snapshot.profile.name) { mutableStateOf(snapshot.profile.name) }
    var address by remember(snapshot.profile.address) { mutableStateOf(snapshot.profile.address) }
    var staffName by remember { mutableStateOf("") }
    var staffUsername by remember { mutableStateOf("") }
    var staffRole by remember { mutableStateOf("kasir") }

    Column(
        modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Text("Profil usaha", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
        OutlinedTextField(name, { name = it }, label = { Text("Nama usaha") }, modifier = Modifier.fillMaxWidth())
        OutlinedTextField(address, { address = it }, label = { Text("Alamat") }, modifier = Modifier.fillMaxWidth())
        Button(onClick = { onSaveProfile(name, address) }, modifier = Modifier.fillMaxWidth()) {
            Text("Simpan profil")
        }
        Text("Preferensi", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text("Mode gelap", modifier = Modifier.weight(1f))
            androidx.compose.material3.Switch(checked = darkMode, onCheckedChange = onDarkModeChange)
        }
        Text("Tambah karyawan", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
        OutlinedTextField(staffName, { staffName = it }, label = { Text("Nama karyawan") }, modifier = Modifier.fillMaxWidth())
        OutlinedTextField(staffUsername, { staffUsername = it }, label = { Text("ID karyawan") }, modifier = Modifier.fillMaxWidth())
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            FilterChip(selected = staffRole == "kasir", onClick = { staffRole = "kasir" }, label = { Text("Kasir") })
            FilterChip(selected = staffRole == "admin", onClick = { staffRole = "admin" }, label = { Text("Admin") })
        }
        Button(
            onClick = {
                onAddStaff(staffName, staffUsername, staffRole)
                staffName = ""
                staffUsername = ""
            },
            modifier = Modifier.fillMaxWidth(),
        ) { Text("Simpan karyawan") }
        snapshot.staff.forEach { staff ->
            Text("${staff.name} • ${staff.username} • ${staff.role}")
        }
        Text(
            "Data disimpan offline di perangkat ini. Sinkronisasi Firebase/Google akan tersedia setelah konfigurasi Android OAuth dipasang.",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.secondary,
        )
        OutlinedButton(onClick = onLogout, modifier = Modifier.fillMaxWidth()) { Text("Keluar akun") }
    }
}

@Composable
private fun EmptyState(message: String, modifier: Modifier = Modifier) {
    Box(modifier.fillMaxSize().padding(24.dp), contentAlignment = Alignment.Center) {
        Text(message, color = MaterialTheme.colorScheme.secondary)
    }
}

@Composable
private fun ProductDialog(
    product: ProductEntity?,
    categories: List<String>,
    onDismiss: () -> Unit,
    onSave: (String?, String, String, Long, Int) -> Unit,
) {
    var name by remember(product?.id) { mutableStateOf(product?.name.orEmpty()) }
    var category by remember(product?.id) { mutableStateOf(product?.category ?: categories.firstOrNull().orEmpty()) }
    var price by remember(product?.id) { mutableStateOf(product?.price?.toString().orEmpty()) }
    var stock by remember(product?.id) { mutableStateOf(product?.stock?.toString().orEmpty()) }
    val valid = name.isNotBlank() && category.isNotBlank() && (price.toLongOrNull() ?: -1) >= 0

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(if (product == null) "Produk baru" else "Edit produk") },
        text = {
            Column(
                modifier = Modifier.verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                OutlinedTextField(name, { name = it }, label = { Text("Nama produk") }, singleLine = true)
                OutlinedTextField(category, { category = it }, label = { Text("Kategori") }, singleLine = true)
                OutlinedTextField(
                    price,
                    { value -> price = value.filter(Char::isDigit) },
                    label = { Text("Harga (Rp)") },
                    singleLine = true,
                )
                OutlinedTextField(
                    stock,
                    { value -> stock = value.filter { it.isDigit() || it == '-' } },
                    label = { Text("Stok") },
                    singleLine = true,
                )
            }
        },
        confirmButton = {
            TextButton(
                enabled = valid,
                onClick = {
                    onSave(
                        product?.id,
                        name,
                        category,
                        price.toLongOrNull() ?: 0,
                        stock.toIntOrNull() ?: 0,
                    )
                },
            ) { Text("Simpan") }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Batal") } },
    )
}

@Composable
private fun CheckoutDialog(
    cart: List<CartLine>,
    buyer: String,
    onDismiss: () -> Unit,
    onConfirm: (PaymentMethod, Long) -> Unit,
) {
    val total = cart.sumOf { it.price * it.quantity }
    var method by remember { mutableStateOf(PaymentMethod.TUNAI) }
    var received by remember(total) { mutableStateOf(total.toString()) }
    val payment = calculatePayment(total, method, received.toLongOrNull() ?: 0)

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Konfirmasi pembayaran") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Text(if (buyer.isBlank()) "Pelanggan umum" else buyer)
                Text(rupiah(total), style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    PaymentMethod.entries.forEach { option ->
                        FilterChip(
                            selected = method == option,
                            onClick = { method = option },
                            label = { Text(option.name) },
                        )
                    }
                }
                if (method == PaymentMethod.TUNAI) {
                    OutlinedTextField(
                        value = received,
                        onValueChange = { received = it.filter(Char::isDigit) },
                        label = { Text("Uang diterima") },
                        singleLine = true,
                    )
                    if (payment.change > 0) Text("Kembalian ${rupiah(payment.change)}")
                    if (payment.remaining > 0) {
                        Text(
                            "Kurang ${rupiah(payment.remaining)} akan dicatat sebagai hutang.",
                            color = MaterialTheme.colorScheme.error,
                        )
                    }
                }
                Text("Pelanggan: ${if (buyer.isBlank()) "Pelanggan" else buyer}")
            }
        },
        confirmButton = {
            Button(
                enabled = method != PaymentMethod.TUNAI || received.toLongOrNull() != null,
                onClick = { onConfirm(method, received.toLongOrNull() ?: 0) },
            ) { Text("Simpan transaksi") }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Kembali") } },
    )
}

private fun shareText(context: android.content.Context, text: String, title: String) {
    val intent = Intent(Intent.ACTION_SEND).apply {
        type = "text/plain"
        putExtra(Intent.EXTRA_TEXT, text)
    }
    context.startActivity(Intent.createChooser(intent, title))
}
