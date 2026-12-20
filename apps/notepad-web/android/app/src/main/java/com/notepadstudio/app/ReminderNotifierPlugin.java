package com.notepadstudio.app;

import android.Manifest;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "ReminderNotifier")
public class ReminderNotifierPlugin extends Plugin {

    private static final String CHANNEL_ID = "notepad_reminders";
    private static final String CHANNEL_NAME = "To-do Reminders";

    @PluginMethod
    public void showReminder(PluginCall call) {
        String title = call.getString("title", "To-do Reminder");
        String body = call.getString("body", "");
        Integer rawId = call.getInt("id", 1001);
        int notifId = rawId != null ? rawId : 1001;

        Context context = getContext();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            int granted = ContextCompat.checkSelfPermission(
                context,
                Manifest.permission.POST_NOTIFICATIONS
            );
            if (granted != PackageManager.PERMISSION_GRANTED) {
                JSObject denied = new JSObject();
                denied.put("shown", false);
                call.resolve(denied);
                return;
            }
        }

        NotificationManager manager = (NotificationManager) context.getSystemService(
            Context.NOTIFICATION_SERVICE
        );
        if (manager == null) {
            JSObject failed = new JSObject();
            failed.put("shown", false);
            call.resolve(failed);
            return;
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                CHANNEL_ID,
                CHANNEL_NAME,
                NotificationManager.IMPORTANCE_DEFAULT
            );
            channel.setDescription("Reminders for scheduled NotePad Studio to-dos");
            manager.createNotificationChannel(channel);
        }

        Intent launchIntent = new Intent(context, MainActivity.class);
        launchIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            flags |= PendingIntent.FLAG_IMMUTABLE;
        }
        PendingIntent contentIntent = PendingIntent.getActivity(context, notifId, launchIntent, flags);

        NotificationCompat.Builder builder = new NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(context.getApplicationInfo().icon)
            .setContentTitle(title != null ? title : "To-do Reminder")
            .setContentText(body != null ? body : "")
            .setPriority(NotificationCompat.PRIORITY_DEFAULT)
            .setAutoCancel(true)
            .setContentIntent(contentIntent);

        manager.notify(notifId, builder.build());

        JSObject result = new JSObject();
        result.put("shown", true);
        call.resolve(result);
    }
}
