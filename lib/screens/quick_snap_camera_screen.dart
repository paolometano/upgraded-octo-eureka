import 'dart:typed_data';
import 'package:camera/camera.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:image_picker/image_picker.dart';

import '../models/ourly_models.dart';
import '../providers/ourly_ai_provider.dart';
import '../providers/ourly_providers.dart';
import '../utils/media_utils.dart';

/// Quick Snap Camera with live viewfinder (flash toggle, lens flip, gallery fallback)
/// plus a review screen featuring Gemini Vision AI captioning and instant one-tap
/// Send to Chat, Save Memory, or Both.
class QuickSnapCameraScreen extends ConsumerStatefulWidget {
  const QuickSnapCameraScreen({
    super.key,
    required this.space,
    required this.myUid,
  });

  final CoupleSpace space;
  final String myUid;

  @override
  ConsumerState<QuickSnapCameraScreen> createState() =>
      _QuickSnapCameraScreenState();
}

class _QuickSnapCameraScreenState extends ConsumerState<QuickSnapCameraScreen> {
  List<CameraDescription> _cameras = const [];
  CameraController? _controller;
  int _cameraIndex = 0;
  bool _flashOn = false;
  bool _initializing = true;
  String? _cameraError;

  Uint8List? _capturedBytes;
  String? _capturedBase64;
  bool _saving = false;

  final _captionCtrl = TextEditingController();
  final _picker = ImagePicker();

  @override
  void initState() {
    super.initState();
    _initCamera();
  }

  @override
  void dispose() {
    _controller?.dispose();
    _captionCtrl.dispose();
    super.dispose();
  }

  Future<void> _initCamera() async {
    setState(() {
      _initializing = true;
      _cameraError = null;
    });
    try {
      _cameras = await availableCameras();
      if (_cameras.isEmpty) {
        setState(() {
          _initializing = false;
          _cameraError = 'No camera detected. Pick a photo from your library.';
        });
        return;
      }
      await _startController(_cameras[_cameraIndex % _cameras.length]);
    } catch (e) {
      if (mounted) {
        setState(() {
          _initializing = false;
          _cameraError =
              'Camera unavailable ($e). You can still pick a photo from gallery.';
        });
      }
    }
  }

  Future<void> _startController(CameraDescription camera) async {
    final prev = _controller;
    final next = CameraController(
      camera,
      ResolutionPreset.medium,
      enableAudio: false,
      imageFormatGroup: ImageFormatGroup.jpeg,
    );
    await prev?.dispose();
    await next.initialize();
    if (!mounted) {
      await next.dispose();
      return;
    }
    setState(() {
      _controller = next;
      _initializing = false;
      _flashOn = false;
    });
  }

  Future<void> _toggleFlash() async {
    final ctrl = _controller;
    if (ctrl == null || !ctrl.value.isInitialized) return;
    try {
      final next = !_flashOn;
      await ctrl.setFlashMode(next ? FlashMode.torch : FlashMode.off);
      if (mounted) setState(() => _flashOn = next);
    } catch (_) {}
  }

  Future<void> _flipCamera() async {
    if (_cameras.length < 2) return;
    _cameraIndex = (_cameraIndex + 1) % _cameras.length;
    await _startController(_cameras[_cameraIndex]);
  }

  Future<void> _capturePhoto() async {
    final ctrl = _controller;
    if (ctrl == null || !ctrl.value.isInitialized) return;
    try {
      final file = await ctrl.takePicture();
      final bytes = await file.readAsBytes();
      _setCapturedPhoto(bytes);
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Capture failed: $e')),
        );
      }
    }
  }

  Future<void> _pickFromGallery() async {
    try {
      final picked = await _picker.pickImage(
        source: ImageSource.gallery,
        imageQuality: 85,
      );
      if (picked == null) return;
      final bytes = await picked.readAsBytes();
      _setCapturedPhoto(bytes);
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Gallery error: $e')),
        );
      }
    }
  }

  void _setCapturedPhoto(Uint8List rawBytes) {
    final base64 = encodeBytesToCompactBase64(rawBytes);
    if (base64 == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Photo could not be compressed.')),
      );
      return;
    }
    ref.read(ourlyAiProvider.notifier).resetCaptionState();
    setState(() {
      _capturedBytes = decodeBase64Bytes(base64);
      _capturedBase64 = base64;
    });
  }

  Future<void> _suggestAiCaption() async {
    final bytes = _capturedBytes;
    if (bytes == null) return;
    final locLabel = widget.space.locationFor(widget.myUid)?.label ?? '';
    await ref.read(ourlyAiProvider.notifier).suggestPhotoCaption(
          jpegBytes: bytes,
          locationHint: locLabel,
        );
    final aiState = ref.read(ourlyAiProvider);
    if (mounted && aiState.captionText != null) {
      _captionCtrl.text = aiState.captionText!;
    }
  }

  Future<void> _dispatch({
    required bool sendToChat,
    required bool saveToMemories,
  }) async {
    final img = _capturedBase64;
    if (img == null || _saving) return;
    setState(() => _saving = true);
    try {
      final repo = ref.read(ourlyRepositoryProvider);
      final caption = _captionCtrl.text.trim();
      final locLabel = widget.space.locationFor(widget.myUid)?.label ?? '';
      if (sendToChat) {
        await repo.sendMessage(
          space: widget.space,
          text: caption,
          imageBase64: img,
        );
      }
      if (saveToMemories) {
        await repo.addMemory(
          space: widget.space,
          title: caption.isNotEmpty ? caption : 'Quick Snap',
          story: caption,
          dateLabel: todayIsoDate(),
          location: locLabel,
          imageBase64: img,
        );
      }
      if (mounted) {
        final label = sendToChat && saveToMemories
            ? 'Sent to chat & saved to memories!'
            : sendToChat
                ? 'Sent to chat!'
                : 'Saved to memories!';
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(label)),
        );
        Navigator.pop(context);
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Failed to share snap: $e')),
        );
      }
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_capturedBytes != null) {
      return _buildReviewScreen(context);
    }
    return _buildCameraViewfinder(context);
  }

  Widget _buildCameraViewfinder(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Scaffold(
      backgroundColor: Colors.black,
      body: Stack(
        children: [
          Positioned.fill(
            child: _initializing
                ? const Center(
                    child: CircularProgressIndicator(color: Colors.white),
                  )
                : (_controller != null && _controller!.value.isInitialized)
                    ? Center(child: CameraPreview(_controller!))
                    : Center(
                        child: Padding(
                          padding: const EdgeInsets.all(28),
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              const Icon(
                                Icons.no_photography_outlined,
                                color: Colors.white70,
                                size: 48,
                              ),
                              const SizedBox(height: 12),
                              Text(
                                _cameraError ?? 'Camera unavailable',
                                textAlign: TextAlign.center,
                                style: const TextStyle(color: Colors.white),
                              ),
                              const SizedBox(height: 16),
                              FilledButton.icon(
                                onPressed: _pickFromGallery,
                                icon: const Icon(Icons.photo_library_outlined),
                                label: const Text('Pick from Gallery'),
                              ),
                            ],
                          ),
                        ),
                      ),
          ),

          // Top bar
          Positioned(
            top: 0,
            left: 0,
            right: 0,
            child: SafeArea(
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                child: Row(
                  children: [
                    IconButton.filledTonal(
                      onPressed: () => Navigator.pop(context),
                      icon: const Icon(Icons.close_rounded),
                    ),
                    const Spacer(),
                    IconButton.filledTonal(
                      onPressed: _toggleFlash,
                      icon: Icon(
                        _flashOn
                            ? Icons.flash_on_rounded
                            : Icons.flash_off_rounded,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),

          // Bottom shutter dock
          Positioned(
            left: 0,
            right: 0,
            bottom: 0,
            child: SafeArea(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(28, 16, 28, 28),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    IconButton.filledTonal(
                      tooltip: 'Gallery',
                      onPressed: _pickFromGallery,
                      icon: const Icon(Icons.photo_library_outlined),
                    ),
                    GestureDetector(
                      onTap: _capturePhoto,
                      child: Container(
                        width: 78,
                        height: 78,
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          border: Border.all(color: Colors.white, width: 4),
                        ),
                        padding: const EdgeInsets.all(6),
                        child: Container(
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            color: scheme.primary,
                          ),
                        ),
                      ),
                    ),
                    IconButton.filledTonal(
                      tooltip: 'Switch camera',
                      onPressed: _cameras.length > 1 ? _flipCamera : null,
                      icon: const Icon(Icons.cameraswitch_rounded),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildReviewScreen(BuildContext context) {
    final aiState = ref.watch(ourlyAiProvider);
    final scheme = Theme.of(context).colorScheme;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Quick Snap'),
        leading: IconButton(
          icon: const Icon(Icons.refresh_rounded),
          tooltip: 'Retake',
          onPressed: () => setState(() {
            _capturedBytes = null;
            _capturedBase64 = null;
          }),
        ),
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(20),
          child: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 520),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  ClipRRect(
                    borderRadius: BorderRadius.circular(24),
                    child: AspectRatio(
                      aspectRatio: 4 / 3,
                      child: Image.memory(_capturedBytes!, fit: BoxFit.cover),
                    ),
                  ),
                  const SizedBox(height: 16),
                  Row(
                    children: [
                      Expanded(
                        child: TextField(
                          controller: _captionCtrl,
                          textCapitalization: TextCapitalization.sentences,
                          decoration: const InputDecoration(
                            labelText: 'Add a caption (optional)',
                            hintText: 'Coffee run before sunset...',
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      FilledButton.tonalIcon(
                        onPressed:
                            aiState.captionLoading ? null : _suggestAiCaption,
                        icon: aiState.captionLoading
                            ? const SizedBox(
                                width: 16,
                                height: 16,
                                child: CircularProgressIndicator(strokeWidth: 2),
                              )
                            : const Icon(Icons.auto_awesome_rounded, size: 18),
                        label: const Text('AI'),
                      ),
                    ],
                  ),
                  if (aiState.captionError != null) ...[
                    const SizedBox(height: 8),
                    Text(
                      aiState.captionError!,
                      style: Theme.of(context)
                          .textTheme
                          .bodySmall
                          ?.copyWith(color: scheme.error),
                    ),
                  ],
                  const SizedBox(height: 20),
                  FilledButton.icon(
                    onPressed: _saving
                        ? null
                        : () => _dispatch(
                              sendToChat: true,
                              saveToMemories: true,
                            ),
                    icon: const Icon(Icons.bolt_rounded),
                    label: const Text('Send to Chat & Save Memory'),
                  ),
                  const SizedBox(height: 10),
                  Row(
                    children: [
                      Expanded(
                        child: OutlinedButton.icon(
                          onPressed: _saving
                              ? null
                              : () => _dispatch(
                                    sendToChat: true,
                                    saveToMemories: false,
                                  ),
                          icon: const Icon(Icons.send_rounded, size: 18),
                          label: const Text('Chat Only'),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: OutlinedButton.icon(
                          onPressed: _saving
                              ? null
                              : () => _dispatch(
                                    sendToChat: false,
                                    saveToMemories: true,
                                  ),
                          icon: const Icon(Icons.photo_album_outlined, size: 18),
                          label: const Text('Memory Only'),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
