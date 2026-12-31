using System;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Threading;
using System.Windows.Forms;

namespace GstFilingStudio
{
    static class Program
    {
        private static HttpListener _listener;
        private static string _distDir;
        private static volatile bool _running = true;

        [STAThread]
        static void Main()
        {
            string exeDir = AppDomain.CurrentDomain.BaseDirectory;
            _distDir = Path.Combine(exeDir, "dist");

            if (!Directory.Exists(_distDir) || !File.Exists(Path.Combine(_distDir, "index.html")))
            {
                MessageBox.Show(
                    "Could not find the 'dist' folder next to GST Filing Studio.exe.\n\nRun 'windows\\build-desktop.ps1' to build the app first.",
                    "GST Filing Studio",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error
                );
                return;
            }

            int port = GetFreePort();
            string url = string.Format("http://127.0.0.1:{0}/", port);

            try
            {
                _listener = new HttpListener();
                _listener.Prefixes.Add(url);
                _listener.Start();
            }
            catch (Exception ex)
            {
                MessageBox.Show(
                    "Failed to start local server:\n" + ex.Message,
                    "GST Filing Studio",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error
                );
                return;
            }

            Thread serverThread = new Thread(ServeLoop) { IsBackground = true };
            serverThread.Start();

            try
            {
                string browserExe = FindAppBrowser();
                if (!string.IsNullOrEmpty(browserExe))
                {
                    string profileDir = Path.Combine(
                        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                        "GstFilingStudio",
                        "AppProfile"
                    );
                    Directory.CreateDirectory(profileDir);

                    var psi = new ProcessStartInfo
                    {
                        FileName = browserExe,
                        Arguments = string.Format(
                            "--app=\"{0}\" --user-data-dir=\"{1}\" --window-size=1320,820 --no-first-run --no-default-browser-check --disable-features=Translate",
                            url,
                            profileDir
                        ),
                        UseShellExecute = false
                    };

                    using (Process proc = Process.Start(psi))
                    {
                        if (proc != null)
                        {
                            proc.WaitForExit();
                        }
                    }
                }
                else
                {
                    Process.Start(new ProcessStartInfo(url) { UseShellExecute = true });
                    MessageBox.Show(
                        "GST Filing Studio is running at:\n" + url + "\n\nClick OK when you are done to stop the local server.",
                        "GST Filing Studio",
                        MessageBoxButtons.OK,
                        MessageBoxIcon.Information
                    );
                }
            }
            catch (Exception ex)
            {
                MessageBox.Show(
                    "Could not open application window:\n" + ex.Message,
                    "GST Filing Studio",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error
                );
            }
            finally
            {
                _running = false;
                try { _listener.Stop(); _listener.Close(); } catch { }
            }
        }

        private static int GetFreePort()
        {
            var tcp = new TcpListener(IPAddress.Loopback, 0);
            tcp.Start();
            int port = ((IPEndPoint)tcp.LocalEndpoint).Port;
            tcp.Stop();
            return port;
        }

        private static string FindAppBrowser()
        {
            string[] candidates =
            {
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), @"Microsoft\Edge\Application\msedge.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), @"Microsoft\Edge\Application\msedge.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), @"Google\Chrome\Application\chrome.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), @"Google\Chrome\Application\chrome.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), @"Google\Chrome\Application\chrome.exe"),
            };

            foreach (var p in candidates)
            {
                if (!string.IsNullOrEmpty(p) && File.Exists(p)) return p;
            }
            return null;
        }

        private static void ServeLoop()
        {
            string fullRoot = Path.GetFullPath(_distDir);

            while (_running)
            {
                HttpListenerContext ctx = null;
                try
                {
                    ctx = _listener.GetContext();
                }
                catch
                {
                    if (!_running) break;
                    continue;
                }

                try
                {
                    string rawPath = Uri.UnescapeDataString(ctx.Request.Url.AbsolutePath ?? "/");
                    if (rawPath == "/") rawPath = "/index.html";
                    string rel = rawPath.TrimStart('/').Replace('/', Path.DirectorySeparatorChar);
                    string filePath = Path.GetFullPath(Path.Combine(fullRoot, rel));

                    // Security: prevent directory traversal outside dist/
                    if (!filePath.StartsWith(fullRoot, StringComparison.OrdinalIgnoreCase))
                    {
                        ctx.Response.StatusCode = 403;
                        ctx.Response.Close();
                        continue;
                    }

                    if (!File.Exists(filePath))
                    {
                        filePath = Path.Combine(fullRoot, "index.html");
                    }

                    byte[] bytes = File.ReadAllBytes(filePath);
                    ctx.Response.ContentType = GetMimeType(Path.GetExtension(filePath));
                    ctx.Response.ContentLength64 = bytes.Length;
                    ctx.Response.StatusCode = 200;
                    ctx.Response.OutputStream.Write(bytes, 0, bytes.Length);
                    ctx.Response.Close();
                }
                catch
                {
                    try { ctx.Response.StatusCode = 500; ctx.Response.Close(); } catch { }
                }
            }
        }

        private static string GetMimeType(string ext)
        {
            switch ((ext ?? "").ToLowerInvariant())
            {
                case ".html": return "text/html; charset=utf-8";
                case ".js":
                case ".mjs": return "application/javascript; charset=utf-8";
                case ".css": return "text/css; charset=utf-8";
                case ".json": return "application/json; charset=utf-8";
                case ".svg": return "image/svg+xml";
                case ".png": return "image/png";
                case ".jpg":
                case ".jpeg": return "image/jpeg";
                case ".ico": return "image/x-icon";
                case ".woff": return "font/woff";
                case ".woff2": return "font/woff2";
                default: return "application/octet-stream";
            }
        }
    }
}
