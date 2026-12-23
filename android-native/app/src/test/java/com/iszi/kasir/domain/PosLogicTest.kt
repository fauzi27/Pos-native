package com.iszi.kasir.domain

import com.iszi.kasir.data.CartLine
import com.iszi.kasir.data.PaymentMethod
import com.iszi.kasir.data.ProductEntity
import com.iszi.kasir.data.TransactionEntity
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class PosLogicTest {
    @Test
    fun cashPaymentCalculatesChangeAndShortfallAsDebt() {
        assertEquals(
            2_000L,
            calculatePayment(10_000, PaymentMethod.TUNAI, 12_000).change,
        )
        val shortPayment = calculatePayment(10_000, PaymentMethod.TUNAI, 7_000)
        assertEquals(PaymentMethod.HUTANG, shortPayment.method)
        assertEquals(3_000L, shortPayment.remaining)
    }

    @Test
    fun addingExistingProductIncreasesQuantityAndTotal() {
        val product = ProductEntity("tea", "Es Teh", "Minuman", 5_000, 10)
        val cart = addProductToCart(addProductToCart(emptyList(), product), product)
        assertEquals(1, cart.size)
        assertEquals(2, cart.single().quantity)
        assertEquals(10_000L, calculateTotal(cart))
    }

    @Test
    fun productSearchFiltersCategoryAndKeepsFavoritesFirst() {
        val products = listOf(
            ProductEntity("a", "Teh Manis", "Minuman", 5_000, 10),
            ProductEntity("b", "Teh Lemon", "Minuman", 8_000, 10, true),
            ProductEntity("c", "Nasi Goreng", "Makanan", 18_000, 10, true),
        )
        assertEquals(
            listOf("b", "a"),
            filterProducts(products, "Minuman", "teh").map { it.id },
        )
    }

    @Test
    fun reportSeparatesPaymentsAndOutstandingDebt() {
        val transactions = listOf(
            TransactionEntity("1", "A", "[]", 10_000, "TUNAI", 12_000, 2_000, 0, 1),
            TransactionEntity("2", "B", "[]", 8_000, "QRIS", 8_000, 0, 0, 2),
            TransactionEntity("3", "C", "[]", 6_000, "HUTANG", 2_000, 0, 4_000, 3),
        )
        val summary = calculateReport(transactions)
        assertEquals(24_000L, summary.gross)
        assertEquals(12_000L, summary.cash)
        assertEquals(8_000L, summary.qris)
        assertEquals(4_000L, summary.debt)
        assertEquals(3, summary.count)
    }

    @Test
    fun zeroQuantityRemovesLineFromCart() {
        val line = CartLine("a", "Kopi", 12_000, 1)
        assertTrue(updateCartQuantity(listOf(line), 0, -1).isEmpty())
    }
}
