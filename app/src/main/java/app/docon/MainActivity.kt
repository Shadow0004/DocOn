package app.docon

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.util.Base64
import android.webkit.*
import android.widget.Toast
import com.google.mlkit.vision.documentscanner.GmsDocumentScannerOptions
import com.google.mlkit.vision.documentscanner.GmsDocumentScanning
import com.google.mlkit.vision.documentscanner.GmsDocumentScanningResult
import androidx.webkit.WebViewAssetLoader
import java.io.File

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
            override fun shouldInterceptRequest(v: WebView, r: WebResourceRequest) = loader.shouldInterceptRequest(r.url)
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
        web.loadUrl("https://appassets.androidplatform.net/index.html")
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
        if (web.url?.contains("/history") == true && web.canGoBack()) {
            web.goBack()
            return
        }
        // Leaving the app must be deliberate, so unsaved work is not lost
        android.app.AlertDialog.Builder(this).setMessage("Close FolioOffice? Unsaved changes will be lost.")
            .setPositiveButton("Close") { _, _ -> finish() }.setNegativeButton("Stay", null).show()
    }
}
