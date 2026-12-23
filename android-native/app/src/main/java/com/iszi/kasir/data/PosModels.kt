package com.iszi.kasir.data

import androidx.room.Entity
import androidx.room.PrimaryKey

enum class PaymentMethod { TUNAI, QRIS, HUTANG }

data class CartLine(
    val productId: String,
    val name: String,
    val price: Long,
    val quantity: Int,
)

data class PaymentResult(
    val method: PaymentMethod,
    val paid: Long,
    val change: Long,
    val remaining: Long,
)

@Entity(tableName = "products")
data class ProductEntity(
    @PrimaryKey val id: String,
    val name: String,
    val category: String,
    val price: Long,
    val stock: Int,
    val favorite: Boolean = false,
    val ownerEmail: String = "",
)

@Entity(tableName = "categories")
data class CategoryEntity(
    @PrimaryKey val id: String,
    val name: String,
    val ownerEmail: String = "",
)

@Entity(tableName = "transactions")
data class TransactionEntity(
    @PrimaryKey val id: String,
    val buyer: String,
    val itemsJson: String,
    val total: Long,
    val method: String,
    val paid: Long,
    val change: Long,
    val remaining: Long,
    val timestamp: Long,
    val ownerEmail: String = "",
)

@Entity(tableName = "shop_profile")
data class ShopProfileEntity(
    @PrimaryKey val ownerEmail: String = "",
    val name: String = "Usaha Saya",
    val address: String = "Indonesia",
)

@Entity(tableName = "local_accounts")
data class LocalAccountEntity(
    @PrimaryKey val email: String,
    val ownerName: String,
    val passwordHash: String,
    val passwordSalt: String,
)

@Entity(tableName = "staff")
data class StaffEntity(
    @PrimaryKey val id: String,
    val name: String,
    val username: String,
    val role: String,
    val ownerEmail: String = "",
)

data class PosSnapshot(
    val products: List<ProductEntity> = emptyList(),
    val categories: List<CategoryEntity> = emptyList(),
    val transactions: List<TransactionEntity> = emptyList(),
    val profile: ShopProfileEntity = ShopProfileEntity(),
    val staff: List<StaffEntity> = emptyList(),
)
