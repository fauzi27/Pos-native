package com.iszi.kasir.domain

import com.iszi.kasir.data.CartLine
import com.iszi.kasir.data.PaymentMethod
import com.iszi.kasir.data.PaymentResult
import com.iszi.kasir.data.ProductEntity
import com.iszi.kasir.data.TransactionEntity
import java.text.NumberFormat
import java.util.Locale

data class ReportTotals(
    val gross: Long,
    val cash: Long,
    val qris: Long,
    val debt: Long,
    val count: Int,
)

fun calculateTotal(lines: List<CartLine>): Long =
    lines.sumOf { it.price.coerceAtLeast(0) * it.quantity.coerceAtLeast(0) }

fun addProductToCart(lines: List<CartLine>, product: ProductEntity): List<CartLine> {
    val existing = lines.indexOfFirst { it.productId == product.id }
    return if (existing < 0) {
        lines + CartLine(product.id, product.name, product.price, 1)
    } else {
        lines.mapIndexed { index, line ->
            if (index == existing) line.copy(quantity = line.quantity + 1) else line
        }
    }
}

fun updateCartQuantity(lines: List<CartLine>, index: Int, delta: Int): List<CartLine> {
    if (index !in lines.indices) return lines
    val next = lines[index].quantity + delta
    return if (next <= 0) lines.filterIndexed { itemIndex, _ -> itemIndex != index }
    else lines.mapIndexed { itemIndex, line ->
        if (itemIndex == index) line.copy(quantity = next) else line
    }
}

fun calculatePayment(total: Long, method: PaymentMethod, received: Long = total): PaymentResult {
    val safeTotal = total.coerceAtLeast(0)
    return when (method) {
        PaymentMethod.QRIS -> PaymentResult(method, safeTotal, 0, 0)
        PaymentMethod.HUTANG -> PaymentResult(method, 0, 0, safeTotal)
        PaymentMethod.TUNAI -> {
            val paid = received.coerceAtLeast(0)
            when {
                paid > safeTotal -> PaymentResult(method, paid, paid - safeTotal, 0)
                paid < safeTotal -> PaymentResult(PaymentMethod.HUTANG, paid, 0, safeTotal - paid)
                else -> PaymentResult(method, paid, 0, 0)
            }
        }
    }
}

fun filterProducts(
    products: List<ProductEntity>,
    category: String = "Semua",
    query: String = "",
): List<ProductEntity> {
    val cleanQuery = query.trim()
    return products
        .filter { category == "Semua" || it.category.equals(category, ignoreCase = true) }
        .filter { cleanQuery.isEmpty() || it.name.contains(cleanQuery, ignoreCase = true) }
        .sortedWith(compareByDescending<ProductEntity> { it.favorite }.thenBy { it.name.lowercase() })
}

fun calculateReport(transactions: List<TransactionEntity>): ReportTotals {
    var gross = 0L
    var cash = 0L
    var qris = 0L
    var debt = 0L
    transactions.forEach { transaction ->
        gross += transaction.total
        when (transaction.method) {
            PaymentMethod.TUNAI.name -> cash += (transaction.total - transaction.remaining).coerceAtLeast(0)
            PaymentMethod.QRIS.name -> qris += transaction.total
            PaymentMethod.HUTANG.name -> cash += transaction.paid
        }
        debt += transaction.remaining
    }
    return ReportTotals(gross, cash, qris, debt, transactions.size)
}

fun rupiah(value: Long): String {
    val formatter = NumberFormat.getNumberInstance(Locale("id", "ID"))
    formatter.maximumFractionDigits = 0
    return "Rp ${formatter.format(value)}"
}

fun receiptText(transaction: TransactionEntity, shopName: String): String {
    val gson = com.google.gson.Gson()
    val lines = gson.fromJson(
        transaction.itemsJson,
        Array<CartLine>::class.java,
    )?.toList().orEmpty()
    return buildString {
        appendLine(shopName.ifBlank { "ISZI" })
        appendLine(transaction.buyer)
        appendLine()
        lines.forEach { appendLine("${it.name} x${it.quantity} — ${rupiah(it.price * it.quantity)}") }
        appendLine()
        appendLine("Total: ${rupiah(transaction.total)}")
        appendLine("Metode: ${transaction.method}")
        if (transaction.change > 0) appendLine("Kembalian: ${rupiah(transaction.change)}")
        if (transaction.remaining > 0) appendLine("Sisa hutang: ${rupiah(transaction.remaining)}")
        appendLine()
        appendLine("Terima kasih telah berbelanja!")
    }
}
