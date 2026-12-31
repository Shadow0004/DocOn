package app.docon

import android.app.Activity
import android.graphics.Bitmap
import android.graphics.Color
import android.graphics.pdf.PdfRenderer
import android.os.Bundle
import android.os.ParcelFileDescriptor
import android.util.LruCache
import android.view.View
import android.view.ViewGroup
import android.widget.*

class PdfActivity : Activity() {
    private var pfd: ParcelFileDescriptor? = null
    private var pdf: PdfRenderer? = null
    private var cache: LruCache<Int, Bitmap>? = null

    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        pdf = intent.data?.let { uri ->
            runCatching {
                val fd = contentResolver.openFileDescriptor(uri, "r") ?: return@runCatching null
                pfd = fd
                PdfRenderer(fd)
            }.getOrElse {
                runCatching { pfd?.close() }
                pfd = null
                null
            }
        }
        val doc = pdf ?: run {
            Toast.makeText(this, "Cannot open this PDF", Toast.LENGTH_LONG).show()
            return finish()
        }
        val maxKb = (Runtime.getRuntime().maxMemory() / 1024L / 8L).toInt().coerceAtLeast(1024)
        val bitmaps = object : LruCache<Int, Bitmap>(maxKb) {
            override fun sizeOf(key: Int, value: Bitmap) = (value.allocationByteCount / 1024).coerceAtLeast(1)
        }
        cache = bitmaps

        val list = ListView(this)
        list.setBackgroundColor(Color.BLACK)
        list.fitsSystemWindows = true
        list.adapter = object : BaseAdapter() {
            override fun getCount() = doc.pageCount
            override fun getItem(i: Int) = i
            override fun getItemId(i: Int) = i.toLong()
            override fun getView(i: Int, old: View?, parent: ViewGroup): View {
                val view = old as? ImageView ?: ImageView(this@PdfActivity).apply { adjustViewBounds = true }
                val cached = bitmaps.get(i)
                if (cached != null) {
                    view.setImageBitmap(cached)
                    return view
                }
                val bitmap = doc.openPage(i).use { page ->
                    val width = resources.displayMetrics.widthPixels.coerceAtLeast(1)
                    val height = (width.toLong() * page.height / page.width.coerceAtLeast(1)).toInt().coerceAtLeast(1)
                    Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888).apply {
                        eraseColor(Color.WHITE)
                        page.render(this, null, null, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY)
                    }
                }
                bitmaps.put(i, bitmap)
                view.setImageBitmap(bitmap)
                return view
            }
        }
        setContentView(list)
    }

    override fun onDestroy() {
        cache?.evictAll()
        cache = null
        runCatching { pdf?.close() }
        runCatching { pfd?.close() }
        pdf = null
        pfd = null
        super.onDestroy()
    }
}
