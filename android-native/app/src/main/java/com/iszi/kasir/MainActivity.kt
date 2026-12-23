package com.iszi.kasir

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.runtime.getValue
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.iszi.kasir.ui.PosApp
import com.iszi.kasir.ui.PosViewModel
import com.iszi.kasir.ui.theme.ISZITheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            val model: PosViewModel = viewModel()
            val darkMode by model.darkMode.collectAsStateWithLifecycle()
            ISZITheme(darkTheme = darkMode) {
                PosApp(model)
            }
        }
    }
}
