package app.docon

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.util.Base64
import android.webkit.*
import android.widget.Toast
import androidx.webkit.WebViewAssetLoader
import java.io.File

class MainActivity : Activity() {
    private lateinit var web: WebView
    private var chooser: ValueCallback<Array<Uri>>? = null

    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        val loader = WebViewAssetLoader.Builder()
        .addPathHandler("/", WebViewAssetLoader.AssetsPathHandler(this).let { assets ->
    WebViewAssetLoader.PathHandler { path ->
        assets.handle(when (path) { "" -> "index.html"; "editor" -> "editor.html"; else -> path })
    }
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

    @JavascriptInterface
    fun accent(): String = if (Build.VERSION.SDK_INT >= 31)
        String.format("#%06x", 0xffffff and getColor(android.R.color.system_accent1_600)) else "#6750a4"

    @JavascriptInterface
    fun save(name: String, data: String) {
        File(cacheDir, "pending").writeBytes(Base64.decode(data, Base64.DEFAULT))
        runOnUiThread {
            startActivityForResult(Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                .setType("application/octet-stream").putExtra(Intent.EXTRA_TITLE, name), 2)
        }
    }

    override fun onActivityResult(request: Int, result: Int, intent: Intent?) {
        if (request == 1) {
            chooser?.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result, intent))
            chooser = null
        }
        val uri = intent?.data
        if (request == 2 && result == RESULT_OK && uri != null) {
            val ok = runCatching {
                contentResolver.openOutputStream(uri, "wt")!!.use { File(cacheDir, "pending").inputStream().copyTo(it) }
            }.isSuccess
            Toast.makeText(this, if (ok) "Saved" else "Not saved, try again", Toast.LENGTH_LONG).show()
        }
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        // Leaving the app must be deliberate, so unsaved work is not lost
        android.app.AlertDialog.Builder(this).setMessage("Close DocOn? Unsaved changes will be lost.")
            .setPositiveButton("Close") { _, _ -> finish() }.setNegativeButton("Stay", null).show()
    }
}
