package com.nhom36.cafeadmin.ui.common;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Typeface;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import com.google.zxing.BarcodeFormat;
import com.google.zxing.EncodeHintType;
import com.google.zxing.WriterException;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;
import com.google.zxing.qrcode.decoder.ErrorCorrectionLevel;
import java.io.IOException;
import java.io.OutputStream;
import java.util.EnumMap;
import java.util.Map;

/**
 * Tao anh ma QR cua ban (kem ten ban o duoi de in ra dan len ban) va luu vao Thu vien anh.
 * Noi dung QR la chinh ma_qr cua ban (chuoi hex 32 ky tu) - app khach nhap/quet ma nay.
 */
public final class QrImage {

    private QrImage() {}

    /**
     * @param noiDung   ma_qr cua ban
     * @param tieuDe    ten ban, ve duoi ma QR (co the null)
     * @param canhPx    canh cua o vuong chua ma QR, tinh bang pixel
     */
    public static Bitmap tao(String noiDung, String tieuDe, int canhPx) throws WriterException {
        if (noiDung == null || !noiDung.matches("[0-9a-f]{32}")) throw new WriterException("Mã QR bàn không hợp lệ");
        Map<EncodeHintType, Object> hints = new EnumMap<>(EncodeHintType.class);
        hints.put(EncodeHintType.MARGIN, 1);
        hints.put(EncodeHintType.ERROR_CORRECTION, ErrorCorrectionLevel.M);
        BitMatrix m = new QRCodeWriter().encode(noiDung, BarcodeFormat.QR_CODE, canhPx, canhPx, hints);

        int w = m.getWidth();
        int h = m.getHeight();
        int duoi = tieuDe == null || tieuDe.isEmpty() ? 0 : Math.max(canhPx / 7, 40);
        int[] diem = new int[w * h];
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                diem[y * w + x] = m.get(x, y) ? Color.BLACK : Color.WHITE;
            }
        }
        Bitmap bmp = Bitmap.createBitmap(w, h + duoi, Bitmap.Config.ARGB_8888);
        Canvas canvas = new Canvas(bmp);
        canvas.drawColor(Color.WHITE);
        bmp.setPixels(diem, 0, w, 0, 0, w, h);
        if (duoi > 0) {
            Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
            p.setColor(Color.BLACK);
            p.setTypeface(Typeface.DEFAULT_BOLD);
            p.setTextAlign(Paint.Align.CENTER);
            p.setTextSize(duoi * 0.6f);
            canvas.drawText(tieuDe, w / 2f, h + duoi * 0.7f, p);
        }
        return bmp;
    }

    /** Ten file an toan: chi chu/so/gach, bo dau tieng Viet. */
    public static String tenFile(String tieuDe) {
        String s = java.text.Normalizer.normalize(tieuDe == null ? "qr" : tieuDe, java.text.Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .replace('đ', 'd').replace('Đ', 'D')
                .replaceAll("[^A-Za-z0-9]+", "_");
        s = s.replaceAll("^_+|_+$", "");
        return s.isEmpty() ? "qr" : s;
    }

    /** Android 10+ luu vao Pictures/CafeAdmin khong can xin quyen. May cu hon tra false. */
    public static boolean luuVaoThuVien(Context c, Bitmap bmp, String tenFileKhongDuoi) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return false;
        ContentResolver rs = c.getContentResolver();
        ContentValues v = new ContentValues();
        v.put(MediaStore.Images.Media.DISPLAY_NAME, tenFileKhongDuoi + ".png");
        v.put(MediaStore.Images.Media.MIME_TYPE, "image/png");
        v.put(MediaStore.Images.Media.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/CafeAdmin");
        v.put(MediaStore.Images.Media.IS_PENDING, 1);
        Uri uri = rs.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
        if (uri == null) return false;
        try (OutputStream os = rs.openOutputStream(uri)) {
            if (os == null || !bmp.compress(Bitmap.CompressFormat.PNG, 100, os)) {
                rs.delete(uri, null, null);
                return false;
            }
        } catch (IOException e) {
            rs.delete(uri, null, null);
            return false;
        }
        ContentValues xong = new ContentValues();
        xong.put(MediaStore.Images.Media.IS_PENDING, 0);
        rs.update(uri, xong, null, null);
        return true;
    }
}
