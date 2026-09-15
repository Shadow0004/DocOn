import 'dart:convert';
import 'dart:io';
import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:file_picker/file_picker.dart';
import 'package:pdfrx/pdfrx.dart';
import 'package:intl/intl.dart';
import 'package:google_mlkit_document_scanner/google_mlkit_document_scanner.dart';
import 'package:webview_flutter/webview_flutter.dart';
import 'package:google_sign_in/google_sign_in.dart';
import 'package:googleapis/drive/v3.dart' as drive;
import 'package:url_launcher/url_launcher.dart';
import 'package:http/http.dart' as http;

void main() {
  runApp(const DoconApp());
}

class DoconApp extends StatelessWidget {
  const DoconApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Docon',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        colorSchemeSeed: Colors.blueGrey,
        brightness: Brightness.light,
      ),
      home: const HomeScreen(),
    );
  }
}

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  List<Map<String, String>> _recentFiles = [];

  @override
  void initState() {
    super.initState();
    _loadHistory();
  }

  Future<void> _loadHistory() async {
    final prefs = await SharedPreferences.getInstance();
    final String? historyJson = prefs.getString('docon_history');
    
    if (historyJson != null) {
      final List<dynamic> decodedList = jsonDecode(historyJson);
      setState(() {
        _recentFiles = decodedList.map((item) => Map<String, String>.from(item)).toList();
      });
    }
  }

  Future<void> _saveHistory() async {
    final prefs = await SharedPreferences.getInstance();
    final String encodedList = jsonEncode(_recentFiles);
    await prefs.setString('docon_history', encodedList);
  }

  void _addToRecents(String path, String name, String extension) {
    setState(() {
      _recentFiles.removeWhere((item) => item['path'] == path);
      _recentFiles.insert(0, {
        'path': path,
        'name': name,
        'time': DateFormat('MMM d, h:mm a').format(DateTime.now()),
        'ext': extension,
      });
    });
    _saveHistory();
  }

  void _openDocumentEngine(String filePath, String extension) {
    if (extension == 'pdf') {
      Navigator.push(context, MaterialPageRoute(builder: (context) => PdfViewerScreen(filePath: filePath)));
    } else if (['docx', 'doc', 'xlsx', 'xls'].contains(extension)) {
      Navigator.push(context, MaterialPageRoute(builder: (context) => MicrosoftViewerScreen(localFilePath: filePath)));
    }
  }

  Future<void> pickFile() async {
    PlatformFile? file = await FilePicker.pickFile(
      type: FileType.custom,
      allowedExtensions: ['pdf', 'docx', 'doc', 'xlsx', 'xls'],
    );

    if (file != null && file.path != null) {
      String ext = file.extension?.toLowerCase() ?? '';
      _addToRecents(file.path!, file.name, ext);
      _openDocumentEngine(file.path!, ext);
    }
  }

  Future<void> scanDocument() async {
    try {
      final documentScanner = DocumentScanner(
        options: DocumentScannerOptions(
          documentFormats: const {DocumentFormat.pdf},
          mode: ScannerMode.full,
          pageLimit: 25,
          isGalleryImport: true,
        ),
      );
      
      final result = await documentScanner.scanDocument();
      
      if (result != null && result.pdf != null && context.mounted) {
        String tempPdfPath = result.pdf!.uri.replaceAll('file://', '');
        
        String? customName = await _showRenameDialog(context, 'Scanned_Doc_${DateFormat('MMdd_HHmm').format(DateTime.now())}');
        if (customName == null || customName.isEmpty) return;

        String? targetDirectory = await FilePicker.getDirectoryPath();
        
        if (targetDirectory != null) {
          String finalPath = '$targetDirectory/$customName.pdf';
          await File(tempPdfPath).copy(finalPath);

          _addToRecents(finalPath, '$customName.pdf', 'pdf');
          _openDocumentEngine(finalPath, 'pdf');
        }
      }
    } catch (e) {
      debugPrint("Scanner error: $e");
    }
  }

  Future<String?> _showRenameDialog(BuildContext context, String defaultName) async {
    TextEditingController controller = TextEditingController(text: defaultName);
    return showDialog<String>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Name your scan'),
        content: TextField(controller: controller, autofocus: true, decoration: const InputDecoration(labelText: 'File Name')),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context), child: const Text('Cancel')),
          ElevatedButton(onPressed: () => Navigator.pop(context, controller.text), child: const Text('Save')),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Docon', style: TextStyle(fontWeight: FontWeight.w600))),
      body: _recentFiles.isEmpty
          ? Center(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(Icons.history, size: 72, color: Theme.of(context).colorScheme.outline),
                  const SizedBox(height: 16),
                  const Text('No recent files'),
                ],
              ),
            )
          : ListView.builder(
              itemCount: _recentFiles.length,
              itemBuilder: (context, index) {
                final file = _recentFiles[index];
                return ListTile(
                  leading: Icon(
                    file['ext'] == 'pdf' ? Icons.picture_as_pdf : Icons.description,
                    color: file['ext'] == 'pdf' ? Colors.red : Colors.blue,
                  ),
                  title: Text(file['name']!),
                  subtitle: Text('Opened at: ${file['time']}'),
                  onTap: () => _openDocumentEngine(file['path']!, file['ext']!),
                );
              },
            ),
      floatingActionButton: Column(
        mainAxisAlignment: MainAxisAlignment.end,
        crossAxisAlignment: CrossAxisAlignment.end,
        children: [
          FloatingActionButton.extended(
            heroTag: 'scanBtn',
            onPressed: scanDocument,
            icon: const Icon(Icons.document_scanner),
            label: const Text('Scan to PDF'),
          ),
          const SizedBox(height: 12),
          FloatingActionButton.extended(
            heroTag: 'openBtn',
            onPressed: pickFile,
            icon: const Icon(Icons.folder_open),
            label: const Text('Open File'),
          ),
        ],
      ),
    );
  }
}

class PdfViewerScreen extends StatelessWidget {
  final String filePath;
  const PdfViewerScreen({super.key, required this.filePath});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.grey[200],
      appBar: AppBar(title: Text(filePath.split('/').last)),
      body: PdfViewer.file(filePath),
    );
  }
}

// ---------------------------------------------------
// THE NEW GOOGLE WEB ENGINE & AUTO-BRIDGE
// ---------------------------------------------------
class MicrosoftViewerScreen extends StatefulWidget {
  final String localFilePath;
  const MicrosoftViewerScreen({super.key, required this.localFilePath});

  @override
  State<MicrosoftViewerScreen> createState() => _MicrosoftViewerScreenState();
}

class _MicrosoftViewerScreenState extends State<MicrosoftViewerScreen> {
  late final WebViewController _controller;
  bool _isLoading = true;
  String _loadingText = "Authenticating...";
  String? _editUrl; // Stores the link for the Edit button

  @override
  void initState() {
    super.initState();
    _controller = WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..setNavigationDelegate(
        NavigationDelegate(
          onPageFinished: (String url) {
            if (mounted) setState(() => _isLoading = false);
          },
        ),
      );
    
    // Automatically start the upload process when the screen opens
    _initializeDocumentFlow();
  }

    Future<void> _initializeDocumentFlow() async {
    try {
      // 1. SILENT SIGN-IN: Bypasses the account pop-up!
      final googleSignIn = GoogleSignIn.instance;
      await googleSignIn.initialize(
        serverClientId: '655710546831-p6sl9d8sfgc151iv9le67121n8n7mvni.apps.googleusercontent.com', 
      );
      
      // Try to log in silently using the NEW v7 lightweight authentication method
      GoogleSignInAccount? account = await googleSignIn.attemptLightweightAuthentication();
      
      // If silent sign-in fails, show the prompt
      if (account == null) {
         account = await googleSignIn.authenticate(scopeHint: [drive.DriveApi.driveFileScope]);
      }
      
      if (account == null) {
        if (mounted) setState(() => _loadingText = "Sign-in cancelled.");
        return;
      }

      if (mounted) setState(() => _loadingText = "Uploading to Cloud...");

      // 2. Auth Bridge
      final authClient = account.authorizationClient;
      var authorization = await authClient.authorizationForScopes([drive.DriveApi.driveFileScope]);
      if (authorization == null) {
        authorization = await authClient.authorizeScopes([drive.DriveApi.driveFileScope]);
      }
      
      final token = authorization?.accessToken;
      if (token == null) throw Exception('Failed to get token.');
      final driveApi = drive.DriveApi(_GoogleAuthClient(token));

      // 3. Upload File and Convert to Google Format
      final fileToUpload = File(widget.localFilePath);
      final driveFile = drive.File()..name = widget.localFilePath.split('/').last;
      
      String extension = widget.localFilePath.split('.').last.toLowerCase();
      driveFile.mimeType = (extension == 'xlsx' || extension == 'xls') 
          ? 'application/vnd.google-apps.spreadsheet'
          : 'application/vnd.google-apps.document';
      
      final media = drive.Media(fileToUpload.openRead(), fileToUpload.lengthSync());
      final result = await driveApi.files.create(
        driveFile, 
        uploadMedia: media, 
        $fields: 'id, webViewLink' // Requesting the specific URL we need
      );

      final fileId = result.id!;
      _editUrl = result.webViewLink; // Save the browser link for the Edit button!

      if (mounted) setState(() => _loadingText = "Generating Viewer...");

      // 4. Make it Public (So the WebView can access it without a login block)
      final perm = drive.Permission()
        ..type = 'anyone'
        ..role = 'reader';
      await driveApi.permissions.create(perm, fileId);

      // 5. Load your ACTUAL document in the Google WebView!
      final String googleDrivePreviewUrl = 'https://drive.google.com/file/d/$fileId/preview';
      _controller.loadRequest(Uri.parse(googleDrivePreviewUrl));

    } catch (e) {
      debugPrint("Initialization error: $e");
      if (mounted) {
        setState(() => _loadingText = "Error loading document.");
      }
    }
  }


  // The Edit Button is now INSTANT because the file is already uploaded
  Future<void> _openInBrowser() async {
    if (_editUrl != null) {
      await launchUrl(Uri.parse(_editUrl!), mode: LaunchMode.externalApplication);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text(widget.localFilePath.split('/').last),
        backgroundColor: Colors.blue[800], 
        foregroundColor: Colors.white,
        actions: [
          // Only show the Edit button once the background upload is complete
          if (!_isLoading && _editUrl != null)
            IconButton(
              icon: const Icon(Icons.edit_document),
              tooltip: 'Edit in Browser',
              onPressed: _openInBrowser,
            ),
        ],
      ),
      body: Stack(
        children: [
          WebViewWidget(controller: _controller),
          if (_isLoading)
            Container(
              color: Colors.white,
              child: Center(
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    const CircularProgressIndicator(),
                    const SizedBox(height: 16),
                    Text(_loadingText, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w500)),
                  ],
                ),
              ),
            ),
        ],
      ),
    );
  }
}

// ---------------------------------------------------
// CUSTOM AUTH BRIDGE
// ---------------------------------------------------
class _GoogleAuthClient extends http.BaseClient {
  final String _token;
  final http.Client _inner = http.Client();

  _GoogleAuthClient(this._token);

  @override
  Future<http.StreamedResponse> send(http.BaseRequest request) {
    request.headers['Authorization'] = 'Bearer $_token';
    return _inner.send(request);
  }
}
