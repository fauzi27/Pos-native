package com.iszi.kasir.data

import androidx.room.Dao
import androidx.room.Database
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.RoomDatabase
import kotlinx.coroutines.flow.Flow

@Dao
interface PosDao {
    @Query("SELECT * FROM products WHERE ownerEmail = :ownerEmail ORDER BY favorite DESC, name COLLATE NOCASE")
    fun observeProducts(ownerEmail: String): Flow<List<ProductEntity>>

    @Query("SELECT * FROM categories WHERE ownerEmail = :ownerEmail ORDER BY name COLLATE NOCASE")
    fun observeCategories(ownerEmail: String): Flow<List<CategoryEntity>>

    @Query("SELECT * FROM transactions WHERE ownerEmail = :ownerEmail ORDER BY timestamp DESC")
    fun observeTransactions(ownerEmail: String): Flow<List<TransactionEntity>>

    @Query("SELECT * FROM shop_profile WHERE ownerEmail = :ownerEmail")
    fun observeProfile(ownerEmail: String): Flow<ShopProfileEntity?>

    @Query("SELECT * FROM shop_profile WHERE ownerEmail = :ownerEmail")
    suspend fun observeProfileOnce(ownerEmail: String): ShopProfileEntity?

    @Query("SELECT * FROM staff WHERE ownerEmail = :ownerEmail ORDER BY name COLLATE NOCASE")
    fun observeStaff(ownerEmail: String): Flow<List<StaffEntity>>

    @Query("SELECT * FROM local_accounts WHERE email = :email LIMIT 1")
    suspend fun account(email: String): LocalAccountEntity?

    @Query("SELECT COUNT(*) FROM products WHERE ownerEmail = :ownerEmail")
    suspend fun productCount(ownerEmail: String): Int

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun saveProduct(product: ProductEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun saveProducts(products: List<ProductEntity>)

    @Query("DELETE FROM products WHERE id = :id AND ownerEmail = :ownerEmail")
    suspend fun deleteProduct(id: String, ownerEmail: String)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun saveCategory(category: CategoryEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun saveCategories(categories: List<CategoryEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun saveTransaction(transaction: TransactionEntity)

    @Query("DELETE FROM transactions WHERE id = :id AND ownerEmail = :ownerEmail")
    suspend fun deleteTransaction(id: String, ownerEmail: String)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun saveProfile(profile: ShopProfileEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun saveAccount(account: LocalAccountEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun saveStaff(staff: StaffEntity)

    @Query("UPDATE products SET stock = stock - :quantity WHERE id = :productId AND ownerEmail = :ownerEmail")
    suspend fun decrementStock(productId: String, ownerEmail: String, quantity: Int)
}

@Database(
    entities = [
        ProductEntity::class,
        CategoryEntity::class,
        TransactionEntity::class,
        ShopProfileEntity::class,
        LocalAccountEntity::class,
        StaffEntity::class,
    ],
    version = 1,
    exportSchema = false,
)
abstract class PosDatabase : RoomDatabase() {
    abstract fun posDao(): PosDao

    companion object {
        const val FILE_NAME = "iszi-pos.db"
    }
}
