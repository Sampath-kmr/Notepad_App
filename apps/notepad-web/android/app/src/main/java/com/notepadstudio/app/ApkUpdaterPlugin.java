package com.notepadstudio.app;

import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.SystemClock;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.BufferedInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;

@CapacitorPlugin(name = "ApkUpdater")
public class ApkUpdaterPlugin extends Plugin {

    private static final int CONNECT_TIMEOUT_MS = 15000;
    private static final int READ_TIMEOUT_MS = 30000;
    private static final int MAX_REDIRECTS = 8;
    private static final int BUFFER_SIZE = 16384;
    private static final long PROGRESS_THROTTLE_MS = 150L;

    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private final AtomicBoolean downloading = new AtomicBoolean(false);

    @PluginMethod
    public void downloadAndInstall(PluginCall call) {
        String rawUrl = call.getString("url", "");
        if (rawUrl == null || !rawUrl.toLowerCase(Locale.ROOT).startsWith("https://")) {
            call.reject("A valid HTTPS APK download URL is required.");
            return;
        }

        if (!downloading.compareAndSet(false, true)) {
            call.reject("An APK update download is already in progress.");
            return;
        }

        final String urlString = rawUrl.trim();
        executor.execute(() -> {
            try {
                emitProgress(null, "downloading");
                File apkFile = downloadApkToCache(urlString);
                emitProgress(100, "installing");
                launchSystemInstaller(apkFile, call);
            } catch (Exception ex) {
                call.reject("Failed to download and launch APK installer: " + ex.getMessage(), ex);
            } finally {
                downloading.set(false);
            }
        });
    }

    private File downloadApkToCache(String initialUrl) throws IOException {
        Context context = getContext();
        File updatesDir = new File(context.getCacheDir(), "apk-updates");
        if (!updatesDir.exists() && !updatesDir.mkdirs()) {
            throw new IOException("Unable to create APK cache directory.");
        }

        File tempFile = new File(updatesDir, "NotePad-Studio.apk.tmp");
        File targetFile = new File(updatesDir, "NotePad-Studio.apk");
        if (tempFile.exists()) {
            //noinspection ResultOfMethodCallIgnored
            tempFile.delete();
        }

        HttpURLConnection connection = openConnectionFollowingRedirects(initialUrl);
        try {
            long totalBytes = parseContentLength(connection.getHeaderField("Content-Length"));
            long downloadedBytes = 0L;
            int lastEmittedPct = -1;
            long lastEmitMs = 0L;

            try (
                InputStream in = new BufferedInputStream(connection.getInputStream(), BUFFER_SIZE);
                FileOutputStream out = new FileOutputStream(tempFile)
            ) {
                byte[] buffer = new byte[BUFFER_SIZE];
                int read;
                while ((read = in.read(buffer)) != -1) {
                    out.write(buffer, 0, read);
                    downloadedBytes += read;

                    if (totalBytes > 0) {
                        int pct = (int) Math.min(100L, (downloadedBytes * 100L) / totalBytes);
                        long now = SystemClock.elapsedRealtime();
                        if (pct != lastEmittedPct && (pct == 100 || pct - lastEmittedPct >= 2 || now - lastEmitMs >= PROGRESS_THROTTLE_MS)) {
                            lastEmittedPct = pct;
                            lastEmitMs = now;
                            emitProgress(pct, "downloading");
                        }
                    }
                }
                out.flush();
            }
        } finally {
            connection.disconnect();
        }

        if (targetFile.exists()) {
            //noinspection ResultOfMethodCallIgnored
            targetFile.delete();
        }
        if (!tempFile.renameTo(targetFile)) {
            throw new IOException("Unable to finalize downloaded APK file.");
        }
        return targetFile;
    }

    private HttpURLConnection openConnectionFollowingRedirects(String initialUrl) throws IOException {
        String currentUrl = initialUrl;
        for (int attempt = 0; attempt <= MAX_REDIRECTS; attempt++) {
            if (!currentUrl.toLowerCase(Locale.ROOT).startsWith("https://")) {
                throw new IOException("Refused non-HTTPS APK redirect.");
            }
            HttpURLConnection conn = (HttpURLConnection) new URL(currentUrl).openConnection();
            conn.setInstanceFollowRedirects(false);
            conn.setConnectTimeout(CONNECT_TIMEOUT_MS);
            conn.setReadTimeout(READ_TIMEOUT_MS);
            conn.setRequestProperty("User-Agent", "NotePadStudio-Android");
            conn.connect();

            int status = conn.getResponseCode();
            if (
                status == HttpURLConnection.HTTP_MOVED_PERM ||
                status == HttpURLConnection.HTTP_MOVED_TEMP ||
                status == HttpURLConnection.HTTP_SEE_OTHER ||
                status == 307 ||
                status == 308
            ) {
                String location = conn.getHeaderField("Location");
                conn.disconnect();
                if (location == null || location.trim().isEmpty()) {
                    throw new IOException("Redirect missing Location header.");
                }
                currentUrl = new URL(new URL(currentUrl), location).toString();
                continue;
            }

            if (status < 200 || status >= 300) {
                conn.disconnect();
                throw new IOException("HTTP " + status + " while downloading APK.");
            }

            return conn;
        }
        throw new IOException("Too many redirects while downloading APK.");
    }

    private static long parseContentLength(String header) {
        if (header == null || header.trim().isEmpty()) {
            return -1L;
        }
        try {
            long parsed = Long.parseLong(header.trim());
            return parsed > 0 ? parsed : -1L;
        } catch (NumberFormatException ignored) {
            return -1L;
        }
    }

    private void launchSystemInstaller(File apkFile, PluginCall call) {
        if (getActivity() == null) {
            call.reject("Activity unavailable for APK installation.");
            return;
        }
        getActivity().runOnUiThread(() -> {
            try {
                Context context = getContext();
                Uri apkUri = FileProvider.getUriForFile(
                    context,
                    context.getPackageName() + ".fileprovider",
                    apkFile
                );
                Intent installIntent = new Intent(Intent.ACTION_VIEW);
                installIntent.setDataAndType(apkUri, "application/vnd.android.package-archive");
                installIntent.addFlags(
                    Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_GRANT_READ_URI_PERMISSION
                );
                context.startActivity(installIntent);

                JSObject result = new JSObject();
                result.put("started", true);
                call.resolve(result);
            } catch (ActivityNotFoundException | SecurityException | IllegalArgumentException ex) {
                call.reject("Unable to open Android package installer: " + ex.getMessage(), ex);
            }
        });
    }

    private void emitProgress(Integer progress, String status) {
        JSObject payload = new JSObject();
        payload.put("progress", progress == null ? JSObject.NULL : progress);
        payload.put("status", status);
        notifyListeners("downloadProgress", payload);
    }

    @Override
    protected void handleOnDestroy() {
        executor.shutdownNow();
        super.handleOnDestroy();
    }
}
