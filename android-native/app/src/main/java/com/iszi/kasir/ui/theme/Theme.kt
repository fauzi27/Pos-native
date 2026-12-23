package com.iszi.kasir.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

private val LightColors = lightColorScheme(
    primary = Color(0xFF087E75),
    onPrimary = Color.White,
    primaryContainer = Color(0xFFB7F1E8),
    secondary = Color(0xFF48635E),
    background = Color(0xFFF6F7F9),
    surface = Color(0xFFFFFFFF),
    surfaceVariant = Color(0xFFE7ECEB),
    error = Color(0xFFBA1A1A),
)

private val DarkColors = darkColorScheme(
    primary = Color(0xFF78D8C9),
    onPrimary = Color(0xFF003731),
    primaryContainer = Color(0xFF005047),
    secondary = Color(0xFFB1CCC5),
    background = Color(0xFF111918),
    surface = Color(0xFF192321),
    surfaceVariant = Color(0xFF34413E),
)

@Composable
fun ISZITheme(
    darkTheme: Boolean = false,
    content: @Composable () -> Unit,
) {
    MaterialTheme(
        colorScheme = if (darkTheme) DarkColors else LightColors,
        content = content,
    )
}
