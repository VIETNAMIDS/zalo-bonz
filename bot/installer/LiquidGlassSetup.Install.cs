using System;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Interop;
using System.Windows.Media;
using System.Windows.Media.Effects;
using System.Windows.Media.Imaging;
using System.Windows.Shapes;
using Microsoft.Win32;

namespace RuaxbonzGlassSetup
{
    public partial class GlassInstallerWindow : Window
    {
        [ComImport, Guid("DC1C5A9C-E88A-4dde-A5A1-60F82A20AEF7")]
        private class FileOpenDialogCom { }

        [ComImport, Guid("42f85136-db7e-439c-85f1-e4075d135fc8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
        private interface IFileOpenDialog
        {
            [PreserveSig] int Show(IntPtr parent);
            void SetFileTypes();
            void SetFileTypeIndex(uint iFileType);
            void GetFileTypeIndex(out uint piFileType);
            void Advise();
            void Unadvise(uint dwCookie);
            void SetOptions(uint fos);
            void GetOptions(out uint pfos);
            void SetDefaultFolder(IShellItem psi);
            void SetFolder(IShellItem psi);
            void GetFolder(out IShellItem ppsi);
            void GetCurrentSelection(out IShellItem ppsi);
            void SetFileName([MarshalAs(UnmanagedType.LPWStr)] string pszName);
            void GetFileName([MarshalAs(UnmanagedType.LPWStr)] out string pszName);
            void SetTitle([MarshalAs(UnmanagedType.LPWStr)] string pszTitle);
            void SetOkButtonLabel([MarshalAs(UnmanagedType.LPWStr)] string pszText);
            void SetFileNameLabel([MarshalAs(UnmanagedType.LPWStr)] string pszLabel);
            void GetResult(out IShellItem ppsi);
        }

        [ComImport, Guid("43826D1E-E718-42EE-BC55-A1E261C37BFE"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
        private interface IShellItem
        {
            void BindToHandler();
            void GetParent();
            void GetDisplayName(uint sigdnName, [MarshalAs(UnmanagedType.LPWStr)] out string ppszName);
            void GetAttributes();
            void Compare();
        }

        private void BrowseFolder()
        {
            string selected = null;
            try
            {
                var dlg = (IFileOpenDialog)new FileOpenDialogCom();
                uint opts;
                dlg.GetOptions(out opts);

                dlg.SetOptions(opts | 0x20u | 0x40u);
                dlg.SetTitle("Chá»n á»• Ä‘Ä©a hoáº·c thÆ° má»¥c cÃ i Ä‘áº·t ruaxbonz Zalo PC");
                var hwnd = new WindowInteropHelper(this).Handle;
                if (dlg.Show(hwnd) == 0)
                {
                    IShellItem item;
                    dlg.GetResult(out item);
                    if (item != null)
                    {
                        item.GetDisplayName(0x80058000u, out selected);
                        Marshal.ReleaseComObject(item);
                    }
                }
                Marshal.ReleaseComObject(dlg);
            }
            catch
            {
                using (var dlg = new System.Windows.Forms.FolderBrowserDialog())
                {
                    dlg.Description = "Chá»n á»• Ä‘Ä©a hoáº·c thÆ° má»¥c cÃ i Ä‘áº·t ruaxbonz Zalo PC";
                    dlg.RootFolder = Environment.SpecialFolder.MyComputer;
                    if (dlg.ShowDialog() == System.Windows.Forms.DialogResult.OK)
                        selected = dlg.SelectedPath;
                }
            }

            if (!string.IsNullOrWhiteSpace(selected))
            {
                string clean = selected.TrimEnd('\\');
                if (clean.Length == 2 && clean[1] == ':') clean += "\\";
                if (!clean.EndsWith("ruaxbonz", StringComparison.OrdinalIgnoreCase))
                    clean = System.IO.Path.Combine(clean, "ruaxbonz");
                _pathBox.Text = clean;
            }
        }

        private async Task StartInstallAsync()
        {
            string targetDir = (_pathBox.Text ?? "").Trim();
            if (string.IsNullOrWhiteSpace(targetDir))
            {
                MessageBox.Show("Vui lÃ²ng chá»n thÆ° má»¥c cÃ i Ä‘áº·t há»£p lá»‡.", "ruaxbonz Zalo PC", MessageBoxButton.OK, MessageBoxImage.Warning);
                return;
            }

            string exePath = Process.GetCurrentProcess().MainModule.FileName;
            long payloadOffset, payloadLength;
            if (!Program.TryFindPayload(exePath, out payloadOffset, out payloadLength))
            {
                MessageBox.Show("KhÃ´ng tÃ¬m tháº¥y gÃ³i dá»¯ liá»‡u cÃ i Ä‘áº·t bÃªn trong file .exe.", "Lá»—i bá»™ cÃ i", MessageBoxButton.OK, MessageBoxImage.Error);
                return;
            }

            _isInstalling = true;
            bool makeDesktop = _desktopCheck.IsChecked == true;
            bool makeStartMenu = _startMenuCheck.IsChecked == true;

            _pageWelcome.Visibility = Visibility.Collapsed;
            _pageProgress.Visibility = Visibility.Visible;

            try
            {
                await Task.Run(() =>
                {

                    UpdateProgress("Äang Ä‘Ã³ng tiáº¿n trÃ¬nh Zalo Ä‘ang cháº¡y...", "Kiá»ƒm tra Zalo.exe / ZaloCall.exe...", 2);
                    foreach (var name in new[] { "Zalo", "ZaloCall", "ZaloCap", "ZaviMeet" })
                    {
                        foreach (var proc in Process.GetProcessesByName(name))
                        {
                            try { proc.Kill(); proc.WaitForExit(1500); } catch { }
                        }
                    }

                    Directory.CreateDirectory(targetDir);

                    UpdateProgress("Äang cÃ i Ä‘áº·t ruaxbonz Zalo PC...", "Äang Ä‘á»c gÃ³i dá»¯ liá»‡u...", 5);
                    using (var fs = new FileStream(exePath, FileMode.Open, FileAccess.Read, FileShare.Read))
                    using (var sub = new SubStream(fs, payloadOffset, payloadLength))
                    using (var zip = new ZipArchive(sub, ZipArchiveMode.Read))
                    {
                        int total = zip.Entries.Count;
                        int done = 0;
                        string fullTarget = System.IO.Path.GetFullPath(targetDir);

                        foreach (var entry in zip.Entries)
                        {
                            string destPath = System.IO.Path.GetFullPath(System.IO.Path.Combine(fullTarget, entry.FullName));
                            if (!destPath.StartsWith(fullTarget, StringComparison.OrdinalIgnoreCase)) continue;

                            if (string.IsNullOrEmpty(entry.Name))
                            {
                                Directory.CreateDirectory(destPath);
                            }
                            else
                            {
                                Directory.CreateDirectory(System.IO.Path.GetDirectoryName(destPath));
                                entry.ExtractToFile(destPath, true);
                            }

                            done++;
                            int pct = 5 + (int)(done * 90.0 / Math.Max(1, total));
                            if (done % 4 == 0 || done == total)
                                UpdateProgress("Äang cÃ i Ä‘áº·t ruaxbonz Zalo PC...", entry.FullName, pct);
                        }
                    }

                    UpdateProgress("Äang táº¡o trÃ¬nh gá»¡ cÃ i Ä‘áº·t...", "Uninstall ruaxbonz.exe", 96);
                    string uninstallerPath = System.IO.Path.Combine(targetDir, "Uninstall ruaxbonz.exe");
                    using (var srcFs = new FileStream(exePath, FileMode.Open, FileAccess.Read, FileShare.Read))
                    using (var dstFs = new FileStream(uninstallerPath, FileMode.Create, FileAccess.Write, FileShare.None))
                    {
                        byte[] stubBuf = new byte[payloadOffset];
                        int totalRead = 0;
                        while (totalRead < stubBuf.Length)
                        {
                            int r = srcFs.Read(stubBuf, totalRead, stubBuf.Length - totalRead);
                            if (r <= 0) break;
                            totalRead += r;
                        }
                        dstFs.Write(stubBuf, 0, totalRead);
                    }
                    RegisterUninstallEntry(targetDir, uninstallerPath);

                    _installedExePath = System.IO.Path.Combine(targetDir, "Zalo.exe");
                    UpdateProgress("Äang táº¡o biá»ƒu tÆ°á»£ng á»©ng dá»¥ng...", "Desktop & Start Menu", 98);

                    if (makeDesktop)
                    {
                        string desk = Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory);
                        CreateShortcut(System.IO.Path.Combine(desk, "ruaxbonz Zalo PC.lnk"), _installedExePath, targetDir, uninstallerPath + ",0");
                    }
                    if (makeStartMenu)
                    {
                        string programs = Environment.GetFolderPath(Environment.SpecialFolder.Programs);
                        string folder = System.IO.Path.Combine(programs, "ruaxbonz Zalo PC");
                        Directory.CreateDirectory(folder);
                        CreateShortcut(System.IO.Path.Combine(folder, "ruaxbonz Zalo PC.lnk"), _installedExePath, targetDir, uninstallerPath + ",0");
                        CreateShortcut(System.IO.Path.Combine(folder, "Gá»¡ cÃ i Ä‘áº·t ruaxbonz.lnk"), uninstallerPath, targetDir, uninstallerPath + ",0");
                    }

                    UpdateProgress("HoÃ n táº¥t!", targetDir, 100);
                });

                _pageProgress.Visibility = Visibility.Collapsed;
                _pageDone.Visibility = Visibility.Visible;
            }
            catch (Exception ex)
            {
                _pageProgress.Visibility = Visibility.Collapsed;
                _pageWelcome.Visibility = Visibility.Visible;
                MessageBox.Show("CÃ i Ä‘áº·t tháº¥t báº¡i: " + ex.Message, "Lá»—i cÃ i Ä‘áº·t", MessageBoxButton.OK, MessageBoxImage.Error);
            }
            finally
            {
                _isInstalling = false;
            }
        }

        private async Task StartUninstallAsync()
        {
            string targetDir = (_pathBox.Text ?? "").Trim();
            bool wipeData = _wipeDataCheck.IsChecked == true;
            _isInstalling = true;
            _pageWelcome.Visibility = Visibility.Collapsed;
            _pageProgress.Visibility = Visibility.Visible;

            try
            {
                await Task.Run(() =>
                {
                    UpdateProgress("Äang Ä‘Ã³ng tiáº¿n trÃ¬nh Zalo...", "Zalo.exe / ZaloCall.exe", 15);
                    foreach (var name in new[] { "Zalo", "ZaloCall", "ZaloCap", "ZaviMeet" })
                    {
                        foreach (var proc in Process.GetProcessesByName(name))
                        {
                            try { proc.Kill(); proc.WaitForExit(1500); } catch { }
                        }
                    }

                    UpdateProgress("Äang xÃ³a biá»ƒu tÆ°á»£ng & má»¥c Ä‘Äƒng kÃ½...", "Desktop / Start Menu / Control Panel", 45);
                    try
                    {
                        string deskLnk = System.IO.Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), "ruaxbonz Zalo PC.lnk");
                        if (File.Exists(deskLnk)) File.Delete(deskLnk);
                        string smFolder = System.IO.Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs), "ruaxbonz Zalo PC");
                        if (Directory.Exists(smFolder)) Directory.Delete(smFolder, true);
                        using (var k = Registry.CurrentUser.OpenSubKey(@"Software\Microsoft\Windows\CurrentVersion\Uninstall", true))
                        {
                            if (k != null) { k.DeleteSubKeyTree("ruaxbonz", false); }
                        }
                    }
                    catch { }

                    if (wipeData)
                    {
                        UpdateProgress("Äang xÃ³a dá»¯ liá»‡u ZaloData...", "AppData\\Roaming\\ZaloData", 65);
                        try
                        {
                            string zaloData = System.IO.Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "ZaloData");
                            if (Directory.Exists(zaloData)) Directory.Delete(zaloData, true);
                        }
                        catch { }
                    }

                    UpdateProgress("Äang xÃ³a tá»‡p á»©ng dá»¥ng...", targetDir, 85);
                    string selfExe = Process.GetCurrentProcess().MainModule.FileName;
                    if (Directory.Exists(targetDir))
                    {
                        foreach (var dir in Directory.GetDirectories(targetDir))
                        {
                            try { Directory.Delete(dir, true); } catch { }
                        }
                        foreach (var f in Directory.GetFiles(targetDir))
                        {
                            if (string.Equals(f, selfExe, StringComparison.OrdinalIgnoreCase)) continue;
                            try { File.Delete(f); } catch { }
                        }
                    }

                    try
                    {
                        Process.Start(new ProcessStartInfo
                        {
                            FileName = "cmd.exe",
                            Arguments = "/c timeout /t 2 /nobreak >nul & del /f /q \"" + selfExe + "\" & rmdir /s /q \"" + targetDir + "\"",
                            WindowStyle = ProcessWindowStyle.Hidden,
                            CreateNoWindow = true
                        });
                    }
                    catch { }

                    UpdateProgress("ÄÃ£ gá»¡ cÃ i Ä‘áº·t xong!", targetDir, 100);
                });

                _doneSubText.Text = "ruaxbonz Zalo PC Ä‘Ã£ Ä‘Æ°á»£c gá»¡ cÃ i Ä‘áº·t khá»i mÃ¡y tÃ­nh cá»§a báº¡n.";
                _pageProgress.Visibility = Visibility.Collapsed;
                _pageDone.Visibility = Visibility.Visible;
            }
            catch (Exception ex)
            {
                _pageProgress.Visibility = Visibility.Collapsed;
                _pageWelcome.Visibility = Visibility.Visible;
                MessageBox.Show("Gá»¡ cÃ i Ä‘áº·t gáº·p lá»—i: " + ex.Message, "Lá»—i gá»¡ cÃ i Ä‘áº·t", MessageBoxButton.OK, MessageBoxImage.Error);
            }
            finally
            {
                _isInstalling = false;
            }
        }

        private static void RegisterUninstallEntry(string targetDir, string uninstallerPath)
        {
            try
            {
                using (var key = Registry.CurrentUser.CreateSubKey(@"Software\Microsoft\Windows\CurrentVersion\Uninstall\ruaxbonz"))
                {
                    if (key == null) return;
                    key.SetValue("DisplayName", "ruaxbonz Zalo PC");
                    key.SetValue("DisplayVersion", "25.2.2");
                    key.SetValue("Publisher", "ruaxbonz");
                    key.SetValue("InstallLocation", targetDir);
                    key.SetValue("DisplayIcon", uninstallerPath + ",0");
                    key.SetValue("UninstallString", "\"" + uninstallerPath + "\" --uninstall");
                    key.SetValue("NoModify", 1, RegistryValueKind.DWord);
                    key.SetValue("NoRepair", 1, RegistryValueKind.DWord);
                }
            }
            catch { }
        }

        private void UpdateProgress(string status, string file, int percent)
        {
            Dispatcher.BeginInvoke(new Action(() =>
            {
                _statusText.Text = status;
                _fileText.Text = file;
                _percentText.Text = percent + "%";
                double trackW = _progressTrack.ActualWidth > 0 ? _progressTrack.ActualWidth : 480;
                _progressFill.Width = trackW * Math.Max(0, Math.Min(100, percent)) / 100.0;
            }));
        }

        private static void CreateShortcut(string shortcutPath, string targetExe, string workingDir, string iconLocation)
        {
            try
            {
                Type shellType = Type.GetTypeFromProgID("WScript.Shell");
                dynamic shell = Activator.CreateInstance(shellType);
                dynamic shortcut = shell.CreateShortcut(shortcutPath);
                shortcut.TargetPath = targetExe;
                shortcut.WorkingDirectory = workingDir;
                shortcut.IconLocation = string.IsNullOrEmpty(iconLocation) ? (targetExe + ",0") : iconLocation;
                shortcut.Description = "ruaxbonz Zalo PC v25.2.2";
                shortcut.Save();
            }
            catch { }
        }
    }
}


