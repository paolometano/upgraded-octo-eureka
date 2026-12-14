import 'dart:convert';
import 'dart:typed_data';
import 'package:image/image.dart' as img;

/// Resizes and compresses raw image bytes to a compact JPEG Base64 string
/// guaranteed to stay under 300,000 characters for Firestore document storage.
String? encodeBytesToCompactBase64(Uint8List rawBytes, {int maxDim = 640}) {
  try {
    final decoded = img.decodeImage(rawBytes);
    if (decoded == null) return null;

    final oriented = img.bakeOrientation(decoded);
    final img.Image resized;
    if (oriented.width > maxDim || oriented.height > maxDim) {
      if (oriented.width >= oriented.height) {
        resized = img.copyResize(oriented, width: maxDim);
      } else {
        resized = img.copyResize(oriented, height: maxDim);
      }
    } else {
      resized = oriented;
    }

    var quality = 78;
    var jpegBytes = Uint8List.fromList(img.encodeJpg(resized, quality: quality));
    while (jpegBytes.length > 190000 && quality > 35) {
      quality -= 12;
      jpegBytes = Uint8List.fromList(img.encodeJpg(resized, quality: quality));
    }

    final encoded = base64Encode(jpegBytes);
    return encoded.length <= 300000 ? encoded : null;
  } catch (_) {
    return null;
  }
}

/// Decodes a Base64 photo string safely into bytes for `Image.memory`.
Uint8List? decodeBase64Bytes(String? base64String) {
  if (base64String == null || base64String.trim().isEmpty) return null;
  try {
    return base64Decode(base64String);
  } catch (_) {
    return null;
  }
}
