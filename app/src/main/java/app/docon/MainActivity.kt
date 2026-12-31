package app.docon

import android.app.Activity
import android.content.Intent
import android.content.res.Configuration
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.util.Base64
import android.view.View
import android.view.WindowInsetsController
import android.view.WindowManager
import android.webkit.*
import android.widget.Toast
import com.google.mlkit.vision.documentscanner.GmsDocumentScannerOptions
import com.google.mlkit.vision.documentscanner.GmsDocumentScanning
import com.google.mlkit.vision.documentscanner.GmsDocumentScanningResult
import androidx.webkit.WebViewAssetLoader
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayInputStream
import java.io.File
import java.net.HttpURLConnection
import java.net.URL

class MainActivity : Activity() {
    private lateinit var web: WebView
    private var chooser: ValueCallback<Array<Uri>>? = null
    private var pending: File? = null

    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        pending = state?.getString("pending")?.let(::File)
        val loader = WebViewAssetLoader.Builder()
            .addPathHandler("/", WebViewAssetLoader.AssetsPathHandler(this).let { assets ->
                WebViewAssetLoader.PathHandler { path -> assets.handle(when (path) { "" -> "index.html"; "editor" -> "editor.html"; "history" -> "history.html"; else -> path }) }
            }).build()
        web = WebView(this)
        web.settings.javaScriptEnabled = true
        web.settings.domStorageEnabled = true
        web.addJavascriptInterface(this, "Native")
        web.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(v: WebView, r: WebResourceRequest): WebResourceResponse? =
                if (r.url.host == "appassets.androidplatform.net") loader.shouldInterceptRequest(r.url)
                else WebResourceResponse("text/plain", "utf-8", 403, "Forbidden", emptyMap(), ByteArrayInputStream(ByteArray(0)))
        }
        web.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(v: WebView, cb: ValueCallback<Array<Uri>>, p: FileChooserParams): Boolean {
                chooser?.onReceiveValue(null)
                chooser = cb
                startActivityForResult(p.createIntent().setType("*/*"), 1)
                return true
            }
        }
        setContentView(web)
        web.fitsSystemWindows = true
        applySystemBars()
        web.loadUrl("https://appassets.androidplatform.net/index.html")
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        applySystemBars()
    }

    private fun applySystemBars(mode: String = getThemeMode()) {
        val dark = when (mode) {
            "dark" -> true
            "light" -> false
            else -> (resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES
        }
        val bg = if (dark) 0xFF121116.toInt() else 0xFFF4F2F8.toInt()
        window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS)
        @Suppress("DEPRECATION")
        window.statusBarColor = bg
        @Suppress("DEPRECATION")
        window.navigationBarColor = bg
        window.decorView.setBackgroundColor(bg)
        if (::web.isInitialized) web.setBackgroundColor(bg)
        if (Build.VERSION.SDK_INT >= 29) {
            window.isNavigationBarContrastEnforced = false
        }
        if (Build.VERSION.SDK_INT >= 30) {
            val mask = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS or
                WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS
            window.insetsController?.setSystemBarsAppearance(if (dark) 0 else mask, mask)
        } else {
            @Suppress("DEPRECATION")
            var flags = window.decorView.systemUiVisibility
            @Suppress("DEPRECATION")
            val lightMask = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR or View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR
            flags = if (dark) (flags and lightMask.inv()) else (flags or lightMask)
            @Suppress("DEPRECATION")
            window.decorView.systemUiVisibility = flags
        }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        pending?.let { outState.putString("pending", it.absolutePath) }
    }

    override fun onDestroy() {
        if (isFinishing) pending?.delete()
        super.onDestroy()
    }

    @JavascriptInterface
    fun scan() = runOnUiThread {
        val options = GmsDocumentScannerOptions.Builder().setGalleryImportAllowed(true)
            .setResultFormats(GmsDocumentScannerOptions.RESULT_FORMAT_PDF)
            .setScannerMode(GmsDocumentScannerOptions.SCANNER_MODE_FULL).build()
        GmsDocumentScanning.getClient(options).getStartScanIntent(this)
            .addOnSuccessListener { startIntentSenderForResult(it, 3, null, 0, 0, 0) }
            .addOnFailureListener { Toast.makeText(this, "Scanner unavailable. It needs Google Play services and one first-time download.", Toast.LENGTH_LONG).show() }
    }

    @JavascriptInterface
    fun readPdf() = runOnUiThread {
        startActivityForResult(Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/pdf"), 4)
    }

    @JavascriptInterface
    fun accent(): String = if (Build.VERSION.SDK_INT >= 31)
        String.format("#%06x", 0xffffff and getColor(android.R.color.system_accent1_600)) else "#6750a4"

    @JavascriptInterface
    fun appVersion(): String = runCatching {
        @Suppress("DEPRECATION")
        packageManager.getPackageInfo(packageName, 0).versionName
    }.getOrNull() ?: "0.2.8"

    @JavascriptInterface
    fun getThemeMode(): String =
        getSharedPreferences("folio_prefs", MODE_PRIVATE).getString("theme", "system") ?: "system"

    @JavascriptInterface
    fun setThemeMode(mode: String) {
        val normalized = if (mode == "light" || mode == "dark") mode else "system"
        getSharedPreferences("folio_prefs", MODE_PRIVATE).edit().putString("theme", normalized).apply()
        runOnUiThread { applySystemBars(normalized) }
    }

    @JavascriptInterface
    fun isOnline(): Boolean {
        val cm = getSystemService(ConnectivityManager::class.java) ?: return false
        val caps = cm.getNetworkCapabilities(cm.activeNetwork ?: return false) ?: return false
        return caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET) &&
            caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED)
    }

    @JavascriptInterface
    fun openUrl(url: String) = runOnUiThread {
        if (!url.startsWith("https://github.com/Shadow0004/FolioOffice/")) return@runOnUiThread
        runCatching {
            startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
        }.onFailure {
            Toast.makeText(this, "No browser available to open link", Toast.LENGTH_LONG).show()
        }
    }

    private fun parseSemver(version: String): List<Int> =
        version.trim().removePrefix("v").substringBefore('-').split('.')
            .map { it.toIntOrNull() ?: 0 }

    private fun isNewerVersion(latest: String, current: String): Boolean {
        val a = parseSemver(latest)
        val b = parseSemver(current)
        for (i in 0 until maxOf(a.size, b.size)) {
            val av = a.getOrElse(i) { 0 }
            val bv = b.getOrElse(i) { 0 }
            if (av != bv) return av > bv
        }
        return false
    }

    @JavascriptInterface
    fun checkUpdate() {
        val current = appVersion()
        Thread {
            var status = "error"
            var latest = current
            var url = ""
            var error = ""
            var conn: HttpURLConnection? = null
            try {
                conn = (URL("https://api.github.com/repos/Shadow0004/FolioOffice/releases?per_page=10").openConnection() as HttpURLConnection).apply {
                    connectTimeout = 8000
                    readTimeout = 8000
                    setRequestProperty("Accept", "application/vnd.github+json")
                    setRequestProperty("User-Agent", "FolioOffice-Android")
                }
                val code = conn.responseCode
                if (code !in 200..299) {
                    error = "HTTP $code"
                } else {
                    val body = conn.inputStream.bufferedReader().use { it.readText() }
                    val releases = JSONArray(body)
                    var match: JSONObject? = null
                    for (i in 0 until releases.length()) {
                        val item = releases.optJSONObject(i) ?: continue
                        if (!item.optBoolean("draft", false) && item.optString("tag_name").startsWith("office-v")) {
                            match = item
                            break
                        }
                    }
                    if (match == null) {
                        status = "latest"
                    } else {
                        latest = match.optString("tag_name").removePrefix("office-v").trim()
                        url = match.optString("html_url", "")
                        val assets = match.optJSONArray("assets")
                        if (assets != null) {
                            for (j in 0 until assets.length()) {
                                val asset = assets.optJSONObject(j) ?: continue
                                val dl = asset.optString("browser_download_url", "")
                                if (asset.optString("name").endsWith(".apk", ignoreCase = true) && dl.isNotEmpty()) {
                                    url = dl
                                    break
                                }
                            }
                        }
                        status = if (isNewerVersion(latest, current)) "update" else "latest"
                    }
                }
            } catch (e: Exception) {
                error = e.message ?: e.javaClass.simpleName
            } finally {
                conn?.disconnect()
            }
            val payload = JSONObject()
                .put("status", status)
                .put("current", current)
                .put("latest", latest)
                .put("url", url)
                .put("error", error)
                .toString()
            web.post {
                web.evaluateJavascript("window.__folioUpdate && window.__folioUpdate($payload)", null)
            }
        }.start()
    }

    private fun mimeType(name: String): String = when (name.substringAfterLast('.', "").lowercase()) {
        "docx" -> "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        "xlsx" -> "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        "pptx" -> "application/vnd.openxmlformats-officedocument.presentationml.presentation"
        "pdf" -> "application/pdf"
        "csv" -> "text/csv"
        else -> "application/octet-stream"
    }

    private fun launchCreateDocument(file: File, name: String, mime: String) {
        pending?.delete()
        pending = file
        startActivityForResult(
            Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                .setType(mime).putExtra(Intent.EXTRA_TITLE, name),
            2
        )
    }

    @JavascriptInterface
    fun save(name: String, data: String) {
        var file: File? = null
        val saved = runCatching {
            val tmp = File.createTempFile("pending-", ".tmp", cacheDir)
            file = tmp
            tmp.writeBytes(Base64.decode(data, Base64.DEFAULT))
            tmp
        }.getOrNull()
        runOnUiThread {
            if (saved == null) {
                file?.delete()
                Toast.makeText(this, "Not saved, try again", Toast.LENGTH_LONG).show()
                return@runOnUiThread
            }
            launchCreateDocument(saved, name, mimeType(name))
        }
    }

    override fun onActivityResult(request: Int, result: Int, intent: Intent?) {
        super.onActivityResult(request, result, intent)
        if (request == 1) {
            chooser?.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result, intent))
            chooser = null
        }
        val uri = intent?.data
        if (request == 3 && result == RESULT_OK) {
            GmsDocumentScanningResult.fromActivityResultIntent(intent)?.pdf?.uri?.let { pdf ->
                var file: File? = null
                val copied = runCatching {
                    val tmp = File.createTempFile("scan-", ".pdf", cacheDir)
                    file = tmp
                    contentResolver.openInputStream(pdf)!!.use { input ->
                        tmp.outputStream().use { input.copyTo(it) }
                    }
                    tmp
                }.getOrNull()
                if (copied != null) {
                    launchCreateDocument(copied, "Scan-${System.currentTimeMillis()}.pdf", "application/pdf")
                } else {
                    file?.delete()
                    Toast.makeText(this, "Not saved, try again", Toast.LENGTH_LONG).show()
                }
            }
        }
        if (request == 4 && result == RESULT_OK && uri != null)
            startActivity(Intent(this, PdfActivity::class.java).setData(uri).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION))
        if (request == 2) {
            val src = pending
            pending = null
            if (result == RESULT_OK && uri != null && src != null) {
                val ok = try {
                    contentResolver.openOutputStream(uri, "wt")!!.use { out ->
                        src.inputStream().use { it.copyTo(out) }
                        out.flush()
                    }
                    true
                } catch (_: Exception) {
                    false
                } finally {
                    src.delete()
                }
                Toast.makeText(this, if (ok) "Saved" else "Not saved, try again", Toast.LENGTH_LONG).show()
            } else {
                src?.delete()
            }
        }
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        val currentUrl = web.url ?: ""
        if (currentUrl.contains("/editor")) {
            android.app.AlertDialog.Builder(this)
                .setTitle("Return to Home?")
                .setMessage("Unsaved changes will be lost.")
                .setPositiveButton("Go Home") { _, _ ->
                    web.loadUrl("https://appassets.androidplatform.net/index.html")
                }
                .setNegativeButton("Stay", null)
                .show()
            return
        }
        if (currentUrl.contains("/history") && web.canGoBack()) {
            web.goBack()
            return
        }
        web.evaluateJavascript("window.__folioBack && window.__folioBack()") { result ->
            if (result != "true") finish()
        }
    }
}
