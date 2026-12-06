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

[assembly: AssemblyTitle("ruaxbonz Zalo PC Installer")]
[assembly: AssemblyDescription("Trình cài đặt ruaxbonz Zalo PC v25.2.2 (Apple Liquid Glass)")]
[assembly: AssemblyCompany("ruaxbonz")]
[assembly: AssemblyProduct("ruaxbonz Zalo PC")]
[assembly: AssemblyVersion("25.2.2.0")]
[assembly: AssemblyFileVersion("25.2.2.0")]

namespace RuaxbonzGlassSetup
{
    public class Program
    {
        private const string FooterMagic = "RBGZ2522";

        [STAThread]
        public static void Main(string[] args)
        {
            bool uninstallMode = false;
            if (args != null)
            {
                foreach (var a in args)
                {
                    if (string.Equals(a, "--uninstall", StringComparison.OrdinalIgnoreCase))
                        uninstallMode = true;
                }
            }
            string exeName = System.IO.Path.GetFileName(Process.GetCurrentProcess().MainModule.FileName) ?? "";
            if (!uninstallMode && exeName.IndexOf("uninstall", StringComparison.OrdinalIgnoreCase) >= 0)
                uninstallMode = true;

            var app = new Application();
            var win = new GlassInstallerWindow(uninstallMode);
            app.Run(win);
        }

        public static bool TryFindPayload(string exePath, out long offset, out long length)
        {
            offset = 0;
            length = 0;
            using (var fs = new FileStream(exePath, FileMode.Open, FileAccess.Read, FileShare.Read))
            {
                if (fs.Length < 24) return false;
                fs.Seek(-24, SeekOrigin.End);
                using (var br = new BinaryReader(fs, Encoding.ASCII, true))
                {
                    long off = br.ReadInt64();
                    long len = br.ReadInt64();
                    string magic = Encoding.ASCII.GetString(br.ReadBytes(8));
                    if (magic != FooterMagic || off <= 0 || len <= 0 || off + len > fs.Length - 24)
                        return false;
                    offset = off;
                    length = len;
                    return true;
                }
            }
        }
    }

    public class SubStream : Stream
    {
        private readonly Stream _baseStream;
        private readonly long _offset;
        private readonly long _length;
        private long _position;

        public SubStream(Stream baseStream, long offset, long length)
        {
            _baseStream = baseStream;
            _offset = offset;
            _length = length;
            _baseStream.Seek(_offset, SeekOrigin.Begin);
        }

        public override bool CanRead { get { return true; } }
        public override bool CanSeek { get { return true; } }
        public override bool CanWrite { get { return false; } }
        public override long Length { get { return _length; } }
        public override long Position
        {
            get { return _position; }
            set { Seek(value, SeekOrigin.Begin); }
        }

        public override void Flush() { }

        public override int Read(byte[] buffer, int offset, int count)
        {
            long remaining = _length - _position;
            if (remaining <= 0) return 0;
            if (count > remaining) count = (int)remaining;
            _baseStream.Position = _offset + _position;
            int read = _baseStream.Read(buffer, offset, count);
            _position += read;
            return read;
        }

        public override long Seek(long offset, SeekOrigin origin)
        {
            long target = origin == SeekOrigin.Begin ? offset
                : origin == SeekOrigin.Current ? _position + offset
                : _length + offset;
            if (target < 0) target = 0;
            if (target > _length) target = _length;
            _position = target;
            _baseStream.Position = _offset + _position;
            return _position;
        }

        public override void SetLength(long value) { throw new NotSupportedException(); }
        public override void Write(byte[] buffer, int offset, int count) { throw new NotSupportedException(); }
    }

    public class GlassInstallerWindow : Window
    {
        // Windows 10/11 Acrylic Blur-Behind P/Invoke
        private enum AccentState
        {
            ACCENT_DISABLED = 0,
            ACCENT_ENABLE_BLURBEHIND = 3,
            ACCENT_ENABLE_ACRYLICBLURBEHIND = 4
        }

        [StructLayout(LayoutKind.Sequential)]
        private struct AccentPolicy
        {
            public AccentState AccentState;
            public int AccentFlags;
            public uint GradientColor;
            public int AnimationId;
        }

        [StructLayout(LayoutKind.Sequential)]
        private struct WindowCompositionAttributeData
        {
            public int Attribute;
            public IntPtr Data;
            public int SizeOfData;
        }

        [DllImport("user32.dll")]
        private static extern int SetWindowCompositionAttribute(IntPtr hwnd, ref WindowCompositionAttributeData data);

        [DllImport("dwmapi.dll")]
        private static extern int DwmSetWindowAttribute(IntPtr hwnd, int attr, ref int attrValue, int attrSize);

        [DllImport("gdi32.dll")]
        private static extern IntPtr CreateRoundRectRgn(int x1, int y1, int x2, int y2, int cx, int cy);

        [DllImport("user32.dll")]
        private static extern int SetWindowRgn(IntPtr hWnd, IntPtr hRgn, bool bRedraw);

        private readonly RadialGradientBrush _specularBrush;
        private readonly StackPanel _pageWelcome;
        private readonly StackPanel _pageProgress;
        private readonly StackPanel _pageDone;

        private readonly TextBox _pathBox;
        private readonly CheckBox _desktopCheck;
        private readonly CheckBox _startMenuCheck;
        private readonly TextBlock _statusText;
        private readonly TextBlock _percentText;
        private readonly TextBlock _fileText;
        private readonly Border _progressFill;
        private readonly Grid _progressTrack;
        private readonly TextBlock _doneSubText;

        private string _installedExePath = "";
        private bool _isInstalling = false;
        private readonly bool _uninstallMode;
        private readonly CheckBox _wipeDataCheck;

        public GlassInstallerWindow(bool uninstallMode)
        {
            _uninstallMode = uninstallMode;
            Title = uninstallMode ? "Gỡ cài đặt ruaxbonz Zalo PC 25.2.2" : "Cài đặt ruaxbonz Zalo PC 25.2.2";
            Width = 560;
            Height = 460;
            WindowStartupLocation = WindowStartupLocation.CenterScreen;
            ResizeMode = ResizeMode.NoResize;
            WindowStyle = WindowStyle.None;
            AllowsTransparency = true;
            Background = Brushes.Transparent;
            FontFamily = new FontFamily("Segoe UI Variable, Segoe UI, sans-serif");

            // Load HD embedded avatar.png (fallback to exe icon)
            BitmapSource appIcon = LoadEmbeddedAvatar() ?? LoadSelfIcon();
            if (appIcon != null) Icon = appIcon;

            // Pointer-reactive specular highlight brush (Apple Liquid Glass)
            _specularBrush = new RadialGradientBrush
            {
                RadiusX = 0.55,
                RadiusY = 0.55,
                Center = new Point(0.25, 0.12),
                GradientOrigin = new Point(0.25, 0.12)
            };
            _specularBrush.GradientStops.Add(new GradientStop(Color.FromArgb(46, 255, 255, 255), 0.0));
            _specularBrush.GradientStops.Add(new GradientStop(Color.FromArgb(14, 140, 200, 255), 0.45));
            _specularBrush.GradientStops.Add(new GradientStop(Color.FromArgb(0, 255, 255, 255), 1.0));

            // Outer glass shell with concentric 24px corner radius & 1px specular rim
            var rimBrush = new LinearGradientBrush { StartPoint = new Point(0, 0), EndPoint = new Point(1, 1) };
            rimBrush.GradientStops.Add(new GradientStop(Color.FromArgb(110, 255, 255, 255), 0.0));
            rimBrush.GradientStops.Add(new GradientStop(Color.FromArgb(38, 180, 220, 255), 0.5));
            rimBrush.GradientStops.Add(new GradientStop(Color.FromArgb(72, 255, 255, 255), 1.0));

            var baseGlassBrush = new LinearGradientBrush { StartPoint = new Point(0, 0), EndPoint = new Point(0.3, 1) };
            baseGlassBrush.GradientStops.Add(new GradientStop(Color.FromArgb(204, 18, 25, 38), 0.0));
            baseGlassBrush.GradientStops.Add(new GradientStop(Color.FromArgb(218, 12, 18, 30), 1.0));

            var outerBorder = new Border
            {
                Margin = new Thickness(0),
                CornerRadius = new CornerRadius(24),
                BorderThickness = new Thickness(1.2),
                BorderBrush = rimBrush,
                Background = baseGlassBrush
            };

            var rootGrid = new Grid { ClipToBounds = true };

            // Specular highlight layer
            var sheenLayer = new Border
            {
                CornerRadius = new CornerRadius(23),
                Background = _specularBrush,
                IsHitTestVisible = false
            };
            rootGrid.Children.Add(sheenLayer);

            // Top specular hairline edge (Liquid Glass signature light catch)
            var topCatch = new Border
            {
                VerticalAlignment = VerticalAlignment.Top,
                Height = 1,
                Margin = new Thickness(26, 0, 26, 0),
                IsHitTestVisible = false,
                Background = new LinearGradientBrush(
                    Color.FromArgb(0, 255, 255, 255),
                    Color.FromArgb(130, 255, 255, 255),
                    new Point(0, 0.5),
                    new Point(0.5, 0.5))
                {
                    SpreadMethod = GradientSpreadMethod.Reflect
                }
            };
            rootGrid.Children.Add(topCatch);

            var mainLayout = new DockPanel { Margin = new Thickness(24, 18, 24, 22) };

            // --- Top Bar (macOS traffic lights + glass title pill) ---
            var topBar = new Grid { Height = 30, Margin = new Thickness(0, 0, 0, 14) };
            topBar.MouseLeftButtonDown += (s, e) => { if (e.ButtonState == MouseButtonState.Pressed) DragMove(); };

            var trafficLights = new StackPanel
            {
                Orientation = Orientation.Horizontal,
                VerticalAlignment = VerticalAlignment.Center,
                HorizontalAlignment = HorizontalAlignment.Left
            };
            var btnClose = MakeTrafficDot(Color.FromRgb(255, 95, 87), "Đóng", () => { if (!_isInstalling) Close(); });
            var btnMin = MakeTrafficDot(Color.FromRgb(254, 188, 46), "Thu nhỏ", () => WindowState = WindowState.Minimized);
            var btnZoom = MakeTrafficDot(Color.FromRgb(40, 200, 64), "Căn giữa", () => { Left = (SystemParameters.WorkArea.Width - Width) / 2; Top = (SystemParameters.WorkArea.Height - Height) / 2; });
            trafficLights.Children.Add(btnClose);
            trafficLights.Children.Add(btnMin);
            trafficLights.Children.Add(btnZoom);
            topBar.Children.Add(trafficLights);

            var titlePill = new Border
            {
                HorizontalAlignment = HorizontalAlignment.Center,
                VerticalAlignment = VerticalAlignment.Center,
                CornerRadius = new CornerRadius(12),
                Padding = new Thickness(12, 4, 12, 4),
                Background = new SolidColorBrush(Color.FromArgb(26, 255, 255, 255)),
                BorderBrush = new SolidColorBrush(Color.FromArgb(42, 255, 255, 255)),
                BorderThickness = new Thickness(1),
                Child = new TextBlock
                {
                    Text = uninstallMode ? "ruaxbonz · Zalo PC Uninstaller" : "ruaxbonz · Zalo PC Installer",
                    Foreground = new SolidColorBrush(Color.FromArgb(215, 235, 244, 255)),
                    FontSize = 11.5,
                    FontWeight = FontWeights.Medium
                }
            };
            topBar.Children.Add(titlePill);

            // Top-right Windows-style glass minimize (−) and close (×) buttons
            var rightControls = new StackPanel
            {
                Orientation = Orientation.Horizontal,
                VerticalAlignment = VerticalAlignment.Center,
                HorizontalAlignment = HorizontalAlignment.Right
            };
            var winMinBtn = MakeWindowIconButton("−", false, () => WindowState = WindowState.Minimized);
            var winCloseBtn = MakeWindowIconButton("×", true, () => { if (!_isInstalling) Close(); });
            winCloseBtn.Margin = new Thickness(6, 0, 0, 0);
            rightControls.Children.Add(winMinBtn);
            rightControls.Children.Add(winCloseBtn);
            topBar.Children.Add(rightControls);

            DockPanel.SetDock(topBar, Dock.Top);
            mainLayout.Children.Add(topBar);

            // --- Content Pages Host ---
            var pageHost = new Grid();

            // ==================== PAGE 1: WELCOME & OPTIONS ====================
            _pageWelcome = new StackPanel();

            // Hero header
            var hero = new StackPanel
            {
                Orientation = Orientation.Horizontal,
                Margin = new Thickness(0, 2, 0, 16)
            };

            var iconFrame = new Border
            {
                Width = 68,
                Height = 68,
                CornerRadius = new CornerRadius(34),
                Background = new SolidColorBrush(Color.FromArgb(24, 180, 140, 255)),
                BorderBrush = new SolidColorBrush(Color.FromArgb(95, 220, 200, 255)),
                BorderThickness = new Thickness(1.2),
                Margin = new Thickness(0, 0, 16, 0),
                Child = appIcon != null
                    ? (UIElement)new Image { Source = appIcon, Width = 62, Height = 62, Stretch = Stretch.Uniform }
                    : new TextBlock { Text = "R", FontSize = 28, FontWeight = FontWeights.Bold, Foreground = Brushes.White, HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Center }
            };
            RenderOptions.SetBitmapScalingMode(iconFrame, BitmapScalingMode.HighQuality);
            hero.Children.Add(iconFrame);

            var heroText = new StackPanel { VerticalAlignment = VerticalAlignment.Center };
            heroText.Children.Add(new TextBlock
            {
                Text = uninstallMode ? "Gỡ cài đặt ruaxbonz" : "ruaxbonz Zalo PC",
                FontSize = 22,
                FontWeight = FontWeights.SemiBold,
                Foreground = Brushes.White
            });
            heroText.Children.Add(new TextBlock
            {
                Text = uninstallMode ? "Phiên bản 25.2.2 · Gỡ sạch ứng dụng khỏi máy" : "Phiên bản 25.2.2 · Trải nghiệm mượt mà & bảo mật",
                FontSize = 13,
                Foreground = new SolidColorBrush(Color.FromArgb(190, 203, 219, 240)),
                Margin = new Thickness(0, 3, 0, 6)
            });

            var badges = new StackPanel { Orientation = Orientation.Horizontal };
            badges.Children.Add(MakeBadge("Siêu mượt"));
            badges.Children.Add(MakeBadge("Siêu an toàn"));
            badges.Children.Add(MakeBadge("Siêu bảo mật"));
            heroText.Children.Add(badges);
            hero.Children.Add(heroText);
            _pageWelcome.Children.Add(hero);

            // Concentric frosted card (14px radius) for install location & options
            var configCard = new Border
            {
                CornerRadius = new CornerRadius(14),
                Padding = new Thickness(16),
                Background = new SolidColorBrush(Color.FromArgb(20, 255, 255, 255)),
                BorderBrush = new SolidColorBrush(Color.FromArgb(38, 255, 255, 255)),
                BorderThickness = new Thickness(1),
                Margin = new Thickness(0, 0, 0, 18)
            };

            var cardStack = new StackPanel();
            cardStack.Children.Add(new TextBlock
            {
                Text = "Thư mục cài đặt",
                FontSize = 12,
                FontWeight = FontWeights.Medium,
                Foreground = new SolidColorBrush(Color.FromArgb(200, 210, 224, 245)),
                Margin = new Thickness(0, 0, 0, 8)
            });

            var pathRow = new Grid { Margin = new Thickness(0, 0, 0, 14) };
            pathRow.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
            pathRow.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });

            string defaultDir = uninstallMode
                ? (System.IO.Path.GetDirectoryName(Process.GetCurrentProcess().MainModule.FileName) ?? "")
                : System.IO.Path.Combine(
                    Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                    "Programs", "ruaxbonz");

            _pathBox = new TextBox
            {
                Text = defaultDir,
                Height = 36,
                Padding = new Thickness(10, 0, 10, 0),
                FontSize = 12.5,
                Foreground = Brushes.White,
                CaretBrush = Brushes.White,
                Background = Brushes.Transparent,
                BorderThickness = new Thickness(0),
                IsReadOnly = uninstallMode,
                VerticalContentAlignment = VerticalAlignment.Center
            };
            var pathBorder = new Border
            {
                Height = 36,
                CornerRadius = new CornerRadius(10),
                Background = new SolidColorBrush(Color.FromArgb(62, 8, 12, 22)),
                BorderBrush = new SolidColorBrush(Color.FromArgb(46, 255, 255, 255)),
                BorderThickness = new Thickness(1),
                ClipToBounds = true,
                Child = _pathBox
            };
            Grid.SetColumn(pathBorder, 0);
            pathRow.Children.Add(pathBorder);

            if (!uninstallMode)
            {
                var browseBtn = MakeCapsuleButton("Duyệt...", false, 88, 36);
                browseBtn.Margin = new Thickness(8, 0, 0, 0);
                browseBtn.Click += (s, e) => BrowseFolder();
                Grid.SetColumn(browseBtn, 1);
                pathRow.Children.Add(browseBtn);
            }
            cardStack.Children.Add(pathRow);

            _desktopCheck = MakeGlassCheckBox("Tạo biểu tượng ngoài màn hình (Desktop)", true);
            _desktopCheck.Margin = new Thickness(0, 0, 0, 8);
            _startMenuCheck = MakeGlassCheckBox("Thêm vào Start Menu", true);
            _wipeDataCheck = MakeGlassCheckBox("Xóa luôn dữ liệu đăng nhập & tin nhắn (AppData\\ZaloData)", false);

            if (uninstallMode)
            {
                cardStack.Children.Add(_wipeDataCheck);
            }
            else
            {
                cardStack.Children.Add(_desktopCheck);
                cardStack.Children.Add(_startMenuCheck);
            }

            configCard.Child = cardStack;
            _pageWelcome.Children.Add(configCard);

            // Bottom action bar
            var actionRow = new Grid();
            actionRow.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
            actionRow.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });

            actionRow.Children.Add(new TextBlock
            {
                Text = uninstallMode ? "Mặc định giữ lại tin nhắn Zalo của bạn" : "Không cần quyền Admin · Giữ nguyên tin nhắn cũ",
                FontSize = 11.5,
                Foreground = new SolidColorBrush(Color.FromArgb(155, 195, 212, 236)),
                VerticalAlignment = VerticalAlignment.Center
            });

            if (uninstallMode)
            {
                var uninstallBtn = MakeDangerCapsuleButton("Gỡ cài đặt", 142, 40);
                uninstallBtn.Click += async (s, e) => await StartUninstallAsync();
                Grid.SetColumn(uninstallBtn, 1);
                actionRow.Children.Add(uninstallBtn);
            }
            else
            {
                var installBtn = MakeCapsuleButton("Cài đặt ngay", true, 152, 40);
                installBtn.Click += async (s, e) => await StartInstallAsync();
                Grid.SetColumn(installBtn, 1);
                actionRow.Children.Add(installBtn);
            }
            _pageWelcome.Children.Add(actionRow);

            // ==================== PAGE 2: INSTALLING ====================
            _pageProgress = new StackPanel
            {
                Visibility = Visibility.Collapsed,
                VerticalAlignment = VerticalAlignment.Center,
                Margin = new Thickness(0, 24, 0, 0)
            };

            _statusText = new TextBlock
            {
                Text = "Đang chuẩn bị cài đặt...",
                FontSize = 18,
                FontWeight = FontWeights.SemiBold,
                Foreground = Brushes.White,
                Margin = new Thickness(0, 0, 0, 6)
            };
            _pageProgress.Children.Add(_statusText);

            _fileText = new TextBlock
            {
                Text = "Đang kiểm tra tiến trình Zalo...",
                FontSize = 12,
                Foreground = new SolidColorBrush(Color.FromArgb(180, 195, 215, 240)),
                TextTrimming = TextTrimming.CharacterEllipsis,
                Margin = new Thickness(0, 0, 0, 18)
            };
            _pageProgress.Children.Add(_fileText);

            _progressTrack = new Grid { Height = 12, Margin = new Thickness(0, 0, 0, 10) };
            _progressTrack.Children.Add(new Border
            {
                CornerRadius = new CornerRadius(6),
                Background = new SolidColorBrush(Color.FromArgb(36, 255, 255, 255)),
                BorderBrush = new SolidColorBrush(Color.FromArgb(40, 255, 255, 255)),
                BorderThickness = new Thickness(1)
            });

            var fillGrad = new LinearGradientBrush(Color.FromRgb(10, 132, 255), Color.FromRgb(90, 200, 250), 0);
            _progressFill = new Border
            {
                HorizontalAlignment = HorizontalAlignment.Left,
                Width = 0,
                CornerRadius = new CornerRadius(6),
                Background = fillGrad
            };
            _progressTrack.Children.Add(_progressFill);
            _pageProgress.Children.Add(_progressTrack);

            _percentText = new TextBlock
            {
                Text = "0%",
                FontSize = 12.5,
                FontWeight = FontWeights.SemiBold,
                Foreground = new SolidColorBrush(Color.FromRgb(120, 205, 255)),
                HorizontalAlignment = HorizontalAlignment.Right
            };
            _pageProgress.Children.Add(_percentText);

            // ==================== PAGE 3: DONE ====================
            _pageDone = new StackPanel
            {
                Visibility = Visibility.Collapsed,
                VerticalAlignment = VerticalAlignment.Center,
                HorizontalAlignment = HorizontalAlignment.Center,
                Margin = new Thickness(0, 14, 0, 0)
            };

            var checkCircle = new Border
            {
                Width = 64,
                Height = 64,
                CornerRadius = new CornerRadius(32),
                Background = new SolidColorBrush(Color.FromArgb(42, 48, 209, 88)),
                BorderBrush = new SolidColorBrush(Color.FromArgb(150, 48, 209, 88)),
                BorderThickness = new Thickness(1.5),
                HorizontalAlignment = HorizontalAlignment.Center,
                Margin = new Thickness(0, 0, 0, 16),
                Child = new TextBlock
                {
                    Text = "✓",
                    FontSize = 30,
                    FontWeight = FontWeights.Bold,
                    Foreground = new SolidColorBrush(Color.FromRgb(48, 209, 88)),
                    HorizontalAlignment = HorizontalAlignment.Center,
                    VerticalAlignment = VerticalAlignment.Center
                }
            };
            _pageDone.Children.Add(checkCircle);

            _pageDone.Children.Add(new TextBlock
            {
                Text = "Cài đặt hoàn tất!",
                FontSize = 22,
                FontWeight = FontWeights.SemiBold,
                Foreground = Brushes.White,
                HorizontalAlignment = HorizontalAlignment.Center,
                Margin = new Thickness(0, 0, 0, 6)
            });

            _doneSubText = new TextBlock
            {
                Text = "ruaxbonz Zalo PC v25.2.2 đã sẵn sàng sử dụng.",
                FontSize = 13,
                TextAlignment = TextAlignment.Center,
                Foreground = new SolidColorBrush(Color.FromArgb(190, 205, 220, 240)),
                Margin = new Thickness(0, 0, 0, 24)
            };
            _pageDone.Children.Add(_doneSubText);

            var doneButtons = new StackPanel
            {
                Orientation = Orientation.Horizontal,
                HorizontalAlignment = HorizontalAlignment.Center
            };
            if (!uninstallMode)
            {
                var btnLaunch = MakeCapsuleButton("Mở ruaxbonz Zalo PC", true, 185, 40);
                btnLaunch.Click += (s, e) =>
                {
                    try
                    {
                        if (File.Exists(_installedExePath))
                        {
                            Process.Start(new ProcessStartInfo
                            {
                                FileName = _installedExePath,
                                WorkingDirectory = System.IO.Path.GetDirectoryName(_installedExePath),
                                UseShellExecute = true
                            });
                        }
                    }
                    catch { }
                    Close();
                };
                doneButtons.Children.Add(btnLaunch);
            }
            var btnFinishClose = MakeCapsuleButton("Đóng", uninstallMode, 110, 40);
            if (!uninstallMode) btnFinishClose.Margin = new Thickness(10, 0, 0, 0);
            btnFinishClose.Click += (s, e) => Close();
            doneButtons.Children.Add(btnFinishClose);
            _pageDone.Children.Add(doneButtons);

            pageHost.Children.Add(_pageWelcome);
            pageHost.Children.Add(_pageProgress);
            pageHost.Children.Add(_pageDone);

            mainLayout.Children.Add(pageHost);
            rootGrid.Children.Add(mainLayout);
            outerBorder.Child = rootGrid;
            Content = outerBorder;

            // Pointer-reactive specular highlight movement
            MouseMove += (s, e) =>
            {
                var pos = e.GetPosition(outerBorder);
                if (outerBorder.ActualWidth > 0 && outerBorder.ActualHeight > 0)
                {
                    double rx = Math.Max(0.05, Math.Min(0.95, pos.X / outerBorder.ActualWidth));
                    double ry = Math.Max(0.05, Math.Min(0.95, pos.Y / outerBorder.ActualHeight));
                    _specularBrush.Center = new Point(rx, ry);
                    _specularBrush.GradientOrigin = new Point(rx, ry);
                }
            };

            SourceInitialized += (s, e) => EnableAcrylicBlur();
        }

        private void EnableAcrylicBlur()
        {
            try
            {
                var hwnd = new WindowInteropHelper(this).Handle;
                var source = PresentationSource.FromVisual(this);
                double dpiX = source != null && source.CompositionTarget != null ? source.CompositionTarget.TransformToDevice.M11 : 1.0;
                double dpiY = source != null && source.CompositionTarget != null ? source.CompositionTarget.TransformToDevice.M22 : 1.0;

                // Clip Win32 HWND region directly to exact 24px rounded corners (eliminates square Acrylic halo on Win10)
                int w = (int)Math.Round(Width * dpiX);
                int h = (int)Math.Round(Height * dpiY);
                int rx = (int)Math.Round(48 * dpiX);
                int ry = (int)Math.Round(48 * dpiY);
                IntPtr rgn = CreateRoundRectRgn(0, 0, w + 1, h + 1, rx, ry);
                if (rgn != IntPtr.Zero) SetWindowRgn(hwnd, rgn, true);

                // Rounded corners on Windows 11
                int cornerPref = 2; // DWMWCP_ROUND
                DwmSetWindowAttribute(hwnd, 33, ref cornerPref, sizeof(int));

                // Acrylic frosted glass blur-behind (Windows 10 1803+ & Windows 11)
                var accent = new AccentPolicy
                {
                    AccentState = AccentState.ACCENT_ENABLE_ACRYLICBLURBEHIND,
                    AccentFlags = 2,
                    GradientColor = 0x55101828 // AABBGGRR subtle dark glass tint
                };
                int size = Marshal.SizeOf(accent);
                IntPtr ptr = Marshal.AllocHGlobal(size);
                try
                {
                    Marshal.StructureToPtr(accent, ptr, false);
                    var data = new WindowCompositionAttributeData
                    {
                        Attribute = 19, // WCA_ACCENT_POLICY
                        SizeOfData = size,
                        Data = ptr
                    };
                    SetWindowCompositionAttribute(hwnd, ref data);
                }
                finally
                {
                    Marshal.FreeHGlobal(ptr);
                }
            }
            catch { }
        }

        private static BitmapSource LoadEmbeddedAvatar()
        {
            try
            {
                using (var stream = Assembly.GetExecutingAssembly().GetManifestResourceStream("avatar.png"))
                {
                    if (stream == null) return null;
                    var bmp = new BitmapImage();
                    bmp.BeginInit();
                    bmp.CacheOption = BitmapCacheOption.OnLoad;
                    bmp.StreamSource = stream;
                    bmp.EndInit();
                    bmp.Freeze();
                    return bmp;
                }
            }
            catch { return null; }
        }

        private static BitmapSource LoadSelfIcon()
        {
            try
            {
                string exe = Process.GetCurrentProcess().MainModule.FileName;
                using (var ico = System.Drawing.Icon.ExtractAssociatedIcon(exe))
                {
                    if (ico == null) return null;
                    return Imaging.CreateBitmapSourceFromHIcon(
                        ico.Handle,
                        Int32Rect.Empty,
                        BitmapSizeOptions.FromWidthAndHeight(64, 64));
                }
            }
            catch { return null; }
        }

        private static Button MakeWindowIconButton(string glyph, bool isClose, Action onClick)
        {
            var normalBg = new SolidColorBrush(Color.FromArgb(26, 255, 255, 255));
            var hoverBg = isClose
                ? new SolidColorBrush(Color.FromArgb(200, 232, 17, 35))
                : new SolidColorBrush(Color.FromArgb(56, 255, 255, 255));

            var btn = new Button
            {
                Content = glyph,
                Width = 28,
                Height = 28,
                Cursor = Cursors.Hand,
                Foreground = new SolidColorBrush(Color.FromArgb(230, 240, 246, 255)),
                FontSize = isClose ? 15 : 14,
                FontWeight = FontWeights.Medium,
                ToolTip = isClose ? "Đóng" : "Thu nhỏ",
                Background = normalBg,
                BorderBrush = new SolidColorBrush(Color.FromArgb(42, 255, 255, 255)),
                BorderThickness = new Thickness(1)
            };

            var tpl = new ControlTemplate(typeof(Button));
            var bd = new FrameworkElementFactory(typeof(Border));
            bd.SetValue(Border.CornerRadiusProperty, new CornerRadius(14));
            bd.SetBinding(Border.BackgroundProperty, new System.Windows.Data.Binding("Background") { RelativeSource = new System.Windows.Data.RelativeSource(System.Windows.Data.RelativeSourceMode.TemplatedParent) });
            bd.SetBinding(Border.BorderBrushProperty, new System.Windows.Data.Binding("BorderBrush") { RelativeSource = new System.Windows.Data.RelativeSource(System.Windows.Data.RelativeSourceMode.TemplatedParent) });
            bd.SetBinding(Border.BorderThicknessProperty, new System.Windows.Data.Binding("BorderThickness") { RelativeSource = new System.Windows.Data.RelativeSource(System.Windows.Data.RelativeSourceMode.TemplatedParent) });
            var cp = new FrameworkElementFactory(typeof(ContentPresenter));
            cp.SetValue(HorizontalAlignmentProperty, HorizontalAlignment.Center);
            cp.SetValue(VerticalAlignmentProperty, VerticalAlignment.Center);
            cp.SetValue(FrameworkElement.MarginProperty, new Thickness(0, -1, 0, 0));
            bd.AppendChild(cp);
            tpl.VisualTree = bd;
            btn.Template = tpl;

            btn.MouseEnter += (s, e) => btn.Background = hoverBg;
            btn.MouseLeave += (s, e) => btn.Background = normalBg;
            btn.Click += (s, e) => onClick();
            return btn;
        }

        private static Button MakeTrafficDot(Color color, string tooltip, Action onClick)
        {
            var btn = new Button
            {
                Width = 13,
                Height = 13,
                Margin = new Thickness(0, 0, 8, 0),
                ToolTip = tooltip,
                Cursor = Cursors.Hand,
                Background = new SolidColorBrush(color),
                BorderThickness = new Thickness(0)
            };
            var tpl = new ControlTemplate(typeof(Button));
            var bd = new FrameworkElementFactory(typeof(Border));
            bd.SetValue(Border.CornerRadiusProperty, new CornerRadius(7));
            bd.SetBinding(Border.BackgroundProperty, new System.Windows.Data.Binding("Background") { RelativeSource = new System.Windows.Data.RelativeSource(System.Windows.Data.RelativeSourceMode.TemplatedParent) });
            tpl.VisualTree = bd;
            btn.Template = tpl;
            btn.Click += (s, e) => onClick();
            return btn;
        }

        private static Border MakeBadge(string text)
        {
            return new Border
            {
                CornerRadius = new CornerRadius(9),
                Padding = new Thickness(8, 2.5, 8, 2.5),
                Margin = new Thickness(0, 0, 6, 0),
                Background = new SolidColorBrush(Color.FromArgb(30, 10, 132, 255)),
                BorderBrush = new SolidColorBrush(Color.FromArgb(72, 100, 190, 255)),
                BorderThickness = new Thickness(1),
                Child = new TextBlock
                {
                    Text = text,
                    FontSize = 10.5,
                    FontWeight = FontWeights.Medium,
                    Foreground = new SolidColorBrush(Color.FromRgb(185, 224, 255))
                }
            };
        }

        private static CheckBox MakeGlassCheckBox(string label, bool isChecked)
        {
            return new CheckBox
            {
                Content = label,
                IsChecked = isChecked,
                Foreground = new SolidColorBrush(Color.FromArgb(225, 232, 240, 252)),
                FontSize = 12.5,
                VerticalContentAlignment = VerticalAlignment.Center,
                Cursor = Cursors.Hand
            };
        }

        private static Button MakeDangerCapsuleButton(string text, double width, double height)
        {
            var btn = MakeCapsuleButton(text, true, width, height);
            btn.Background = new LinearGradientBrush(Color.FromRgb(255, 69, 58), Color.FromRgb(215, 38, 30), 90);
            btn.BorderBrush = new SolidColorBrush(Color.FromArgb(145, 255, 160, 155));
            return btn;
        }

        private static Button MakeCapsuleButton(string text, bool primary, double width, double height)
        {
            var btn = new Button
            {
                Content = text,
                Width = width,
                Height = height,
                Cursor = Cursors.Hand,
                Foreground = Brushes.White,
                FontSize = 13,
                FontWeight = primary ? FontWeights.SemiBold : FontWeights.Medium,
                Background = primary
                    ? (Brush)new LinearGradientBrush(Color.FromRgb(20, 140, 255), Color.FromRgb(0, 102, 235), 90)
                    : new SolidColorBrush(Color.FromArgb(34, 255, 255, 255)),
                BorderBrush = primary
                    ? new SolidColorBrush(Color.FromArgb(130, 150, 215, 255))
                    : new SolidColorBrush(Color.FromArgb(58, 255, 255, 255)),
                BorderThickness = new Thickness(1)
            };

            var tpl = new ControlTemplate(typeof(Button));
            var bd = new FrameworkElementFactory(typeof(Border));
            bd.SetValue(Border.CornerRadiusProperty, new CornerRadius(height / 2));
            bd.SetBinding(Border.BackgroundProperty, new System.Windows.Data.Binding("Background") { RelativeSource = new System.Windows.Data.RelativeSource(System.Windows.Data.RelativeSourceMode.TemplatedParent) });
            bd.SetBinding(Border.BorderBrushProperty, new System.Windows.Data.Binding("BorderBrush") { RelativeSource = new System.Windows.Data.RelativeSource(System.Windows.Data.RelativeSourceMode.TemplatedParent) });
            bd.SetBinding(Border.BorderThicknessProperty, new System.Windows.Data.Binding("BorderThickness") { RelativeSource = new System.Windows.Data.RelativeSource(System.Windows.Data.RelativeSourceMode.TemplatedParent) });
            var cp = new FrameworkElementFactory(typeof(ContentPresenter));
            cp.SetValue(HorizontalAlignmentProperty, HorizontalAlignment.Center);
            cp.SetValue(VerticalAlignmentProperty, VerticalAlignment.Center);
            bd.AppendChild(cp);
            tpl.VisualTree = bd;
            btn.Template = tpl;
            return btn;
        }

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
                // FOS_PICKFOLDERS (0x20) | FOS_FORCEFILESYSTEM (0x40)
                dlg.SetOptions(opts | 0x20u | 0x40u);
                dlg.SetTitle("Chọn ổ đĩa hoặc thư mục cài đặt ruaxbonz Zalo PC");
                var hwnd = new WindowInteropHelper(this).Handle;
                if (dlg.Show(hwnd) == 0)
                {
                    IShellItem item;
                    dlg.GetResult(out item);
                    if (item != null)
                    {
                        item.GetDisplayName(0x80058000u, out selected); // SIGDN_FILESYSPATH
                        Marshal.ReleaseComObject(item);
                    }
                }
                Marshal.ReleaseComObject(dlg);
            }
            catch
            {
                using (var dlg = new System.Windows.Forms.FolderBrowserDialog())
                {
                    dlg.Description = "Chọn ổ đĩa hoặc thư mục cài đặt ruaxbonz Zalo PC";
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
                MessageBox.Show("Vui lòng chọn thư mục cài đặt hợp lệ.", "ruaxbonz Zalo PC", MessageBoxButton.OK, MessageBoxImage.Warning);
                return;
            }

            string exePath = Process.GetCurrentProcess().MainModule.FileName;
            long payloadOffset, payloadLength;
            if (!Program.TryFindPayload(exePath, out payloadOffset, out payloadLength))
            {
                MessageBox.Show("Không tìm thấy gói dữ liệu cài đặt bên trong file .exe.", "Lỗi bộ cài", MessageBoxButton.OK, MessageBoxImage.Error);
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
                    // 1) Đóng Zalo đang chạy
                    UpdateProgress("Đang đóng tiến trình Zalo đang chạy...", "Kiểm tra Zalo.exe / ZaloCall.exe...", 2);
                    foreach (var name in new[] { "Zalo", "ZaloCall", "ZaloCap", "ZaviMeet" })
                    {
                        foreach (var proc in Process.GetProcessesByName(name))
                        {
                            try { proc.Kill(); proc.WaitForExit(1500); } catch { }
                        }
                    }

                    Directory.CreateDirectory(targetDir);

                    // 2) Giải nén gói dữ liệu Zalo mod
                    UpdateProgress("Đang cài đặt ruaxbonz Zalo PC...", "Đang đọc gói dữ liệu...", 5);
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
                                UpdateProgress("Đang cài đặt ruaxbonz Zalo PC...", entry.FullName, pct);
                        }
                    }

                    // 3) Tạo Uninstaller giao diện Apple Liquid Glass + đăng ký Programs & Features
                    UpdateProgress("Đang tạo trình gỡ cài đặt...", "Uninstall ruaxbonz.exe", 96);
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

                    // 4) Tạo shortcut Desktop & Start Menu
                    _installedExePath = System.IO.Path.Combine(targetDir, "Zalo.exe");
                    UpdateProgress("Đang tạo biểu tượng ứng dụng...", "Desktop & Start Menu", 98);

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
                        CreateShortcut(System.IO.Path.Combine(folder, "Gỡ cài đặt ruaxbonz.lnk"), uninstallerPath, targetDir, uninstallerPath + ",0");
                    }

                    UpdateProgress("Hoàn tất!", targetDir, 100);
                });

                _pageProgress.Visibility = Visibility.Collapsed;
                _pageDone.Visibility = Visibility.Visible;
            }
            catch (Exception ex)
            {
                _pageProgress.Visibility = Visibility.Collapsed;
                _pageWelcome.Visibility = Visibility.Visible;
                MessageBox.Show("Cài đặt thất bại: " + ex.Message, "Lỗi cài đặt", MessageBoxButton.OK, MessageBoxImage.Error);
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
                    UpdateProgress("Đang đóng tiến trình Zalo...", "Zalo.exe / ZaloCall.exe", 15);
                    foreach (var name in new[] { "Zalo", "ZaloCall", "ZaloCap", "ZaviMeet" })
                    {
                        foreach (var proc in Process.GetProcessesByName(name))
                        {
                            try { proc.Kill(); proc.WaitForExit(1500); } catch { }
                        }
                    }

                    UpdateProgress("Đang xóa biểu tượng & mục đăng ký...", "Desktop / Start Menu / Control Panel", 45);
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
                        UpdateProgress("Đang xóa dữ liệu ZaloData...", "AppData\\Roaming\\ZaloData", 65);
                        try
                        {
                            string zaloData = System.IO.Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "ZaloData");
                            if (Directory.Exists(zaloData)) Directory.Delete(zaloData, true);
                        }
                        catch { }
                    }

                    UpdateProgress("Đang xóa tệp ứng dụng...", targetDir, 85);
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

                    // Tự xóa file Uninstall ruaxbonz.exe + thư mục sau khi đóng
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

                    UpdateProgress("Đã gỡ cài đặt xong!", targetDir, 100);
                });

                _doneSubText.Text = "ruaxbonz Zalo PC đã được gỡ cài đặt khỏi máy tính của bạn.";
                _pageProgress.Visibility = Visibility.Collapsed;
                _pageDone.Visibility = Visibility.Visible;
            }
            catch (Exception ex)
            {
                _pageProgress.Visibility = Visibility.Collapsed;
                _pageWelcome.Visibility = Visibility.Visible;
                MessageBox.Show("Gỡ cài đặt gặp lỗi: " + ex.Message, "Lỗi gỡ cài đặt", MessageBoxButton.OK, MessageBoxImage.Error);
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
