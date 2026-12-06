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
            Title = uninstallMode ? "Gá»¡ cÃ i Ä‘áº·t ruaxbonz Zalo PC 25.2.2" : "CÃ i Ä‘áº·t ruaxbonz Zalo PC 25.2.2";
            Width = 560;
            Height = 460;
            WindowStartupLocation = WindowStartupLocation.CenterScreen;
            ResizeMode = ResizeMode.NoResize;
            WindowStyle = WindowStyle.None;
            AllowsTransparency = true;
            Background = Brushes.Transparent;
            FontFamily = new FontFamily("Segoe UI Variable, Segoe UI, sans-serif");

            BitmapSource appIcon = LoadEmbeddedAvatar() ?? LoadSelfIcon();
            if (appIcon != null) Icon = appIcon;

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

            var sheenLayer = new Border
            {
                CornerRadius = new CornerRadius(23),
                Background = _specularBrush,
                IsHitTestVisible = false
            };
            rootGrid.Children.Add(sheenLayer);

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

            var topBar = new Grid { Height = 30, Margin = new Thickness(0, 0, 0, 14) };
            topBar.MouseLeftButtonDown += (s, e) => { if (e.ButtonState == MouseButtonState.Pressed) DragMove(); };

            var trafficLights = new StackPanel
            {
                Orientation = Orientation.Horizontal,
                VerticalAlignment = VerticalAlignment.Center,
                HorizontalAlignment = HorizontalAlignment.Left
            };
            var btnClose = MakeTrafficDot(Color.FromRgb(255, 95, 87), "ÄÃ³ng", () => { if (!_isInstalling) Close(); });
            var btnMin = MakeTrafficDot(Color.FromRgb(254, 188, 46), "Thu nhá»", () => WindowState = WindowState.Minimized);
            var btnZoom = MakeTrafficDot(Color.FromRgb(40, 200, 64), "CÄƒn giá»¯a", () => { Left = (SystemParameters.WorkArea.Width - Width) / 2; Top = (SystemParameters.WorkArea.Height - Height) / 2; });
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
                    Text = uninstallMode ? "ruaxbonz Â· Zalo PC Uninstaller" : "ruaxbonz Â· Zalo PC Installer",
                    Foreground = new SolidColorBrush(Color.FromArgb(215, 235, 244, 255)),
                    FontSize = 11.5,
                    FontWeight = FontWeights.Medium
                }
            };
            topBar.Children.Add(titlePill);

            var rightControls = new StackPanel
            {
                Orientation = Orientation.Horizontal,
                VerticalAlignment = VerticalAlignment.Center,
                HorizontalAlignment = HorizontalAlignment.Right
            };
            var winMinBtn = MakeWindowIconButton("âˆ’", false, () => WindowState = WindowState.Minimized);
            var winCloseBtn = MakeWindowIconButton("Ã—", true, () => { if (!_isInstalling) Close(); });
            winCloseBtn.Margin = new Thickness(6, 0, 0, 0);
            rightControls.Children.Add(winMinBtn);
            rightControls.Children.Add(winCloseBtn);
            topBar.Children.Add(rightControls);

            DockPanel.SetDock(topBar, Dock.Top);
            mainLayout.Children.Add(topBar);

            var pageHost = new Grid();

            _pageWelcome = new StackPanel();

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
                Text = uninstallMode ? "Gá»¡ cÃ i Ä‘áº·t ruaxbonz" : "ruaxbonz Zalo PC",
                FontSize = 22,
                FontWeight = FontWeights.SemiBold,
                Foreground = Brushes.White
            });
            heroText.Children.Add(new TextBlock
            {
                Text = uninstallMode ? "PhiÃªn báº£n 25.2.2 Â· Gá»¡ sáº¡ch á»©ng dá»¥ng khá»i mÃ¡y" : "PhiÃªn báº£n 25.2.2 Â· Tráº£i nghiá»‡m mÆ°á»£t mÃ  & báº£o máº­t",
                FontSize = 13,
                Foreground = new SolidColorBrush(Color.FromArgb(190, 203, 219, 240)),
                Margin = new Thickness(0, 3, 0, 6)
            });

            var badges = new StackPanel { Orientation = Orientation.Horizontal };
            badges.Children.Add(MakeBadge("SiÃªu mÆ°á»£t"));
            badges.Children.Add(MakeBadge("SiÃªu an toÃ n"));
            badges.Children.Add(MakeBadge("SiÃªu báº£o máº­t"));
            heroText.Children.Add(badges);
            hero.Children.Add(heroText);
            _pageWelcome.Children.Add(hero);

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
                Text = "ThÆ° má»¥c cÃ i Ä‘áº·t",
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
                var browseBtn = MakeCapsuleButton("Duyá»‡t...", false, 88, 36);
                browseBtn.Margin = new Thickness(8, 0, 0, 0);
                browseBtn.Click += (s, e) => BrowseFolder();
                Grid.SetColumn(browseBtn, 1);
                pathRow.Children.Add(browseBtn);
            }
            cardStack.Children.Add(pathRow);

            _desktopCheck = MakeGlassCheckBox("Táº¡o biá»ƒu tÆ°á»£ng ngoÃ i mÃ n hÃ¬nh (Desktop)", true);
            _desktopCheck.Margin = new Thickness(0, 0, 0, 8);
            _startMenuCheck = MakeGlassCheckBox("ThÃªm vÃ o Start Menu", true);
            _wipeDataCheck = MakeGlassCheckBox("XÃ³a luÃ´n dá»¯ liá»‡u Ä‘Äƒng nháº­p & tin nháº¯n (AppData\\ZaloData)", false);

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

            var actionRow = new Grid();
            actionRow.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
            actionRow.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });

            actionRow.Children.Add(new TextBlock
            {
                Text = uninstallMode ? "Máº·c Ä‘á»‹nh giá»¯ láº¡i tin nháº¯n Zalo cá»§a báº¡n" : "KhÃ´ng cáº§n quyá»n Admin Â· Giá»¯ nguyÃªn tin nháº¯n cÅ©",
                FontSize = 11.5,
                Foreground = new SolidColorBrush(Color.FromArgb(155, 195, 212, 236)),
                VerticalAlignment = VerticalAlignment.Center
            });

            if (uninstallMode)
            {
                var uninstallBtn = MakeDangerCapsuleButton("Gá»¡ cÃ i Ä‘áº·t", 142, 40);
                uninstallBtn.Click += async (s, e) => await StartUninstallAsync();
                Grid.SetColumn(uninstallBtn, 1);
                actionRow.Children.Add(uninstallBtn);
            }
            else
            {
                var installBtn = MakeCapsuleButton("CÃ i Ä‘áº·t ngay", true, 152, 40);
                installBtn.Click += async (s, e) => await StartInstallAsync();
                Grid.SetColumn(installBtn, 1);
                actionRow.Children.Add(installBtn);
            }
            _pageWelcome.Children.Add(actionRow);

            _pageProgress = new StackPanel
            {
                Visibility = Visibility.Collapsed,
                VerticalAlignment = VerticalAlignment.Center,
                Margin = new Thickness(0, 24, 0, 0)
            };

            _statusText = new TextBlock
            {
                Text = "Äang chuáº©n bá»‹ cÃ i Ä‘áº·t...",
                FontSize = 18,
                FontWeight = FontWeights.SemiBold,
                Foreground = Brushes.White,
                Margin = new Thickness(0, 0, 0, 6)
            };
            _pageProgress.Children.Add(_statusText);

            _fileText = new TextBlock
            {
                Text = "Äang kiá»ƒm tra tiáº¿n trÃ¬nh Zalo...",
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
                    Text = "âœ“",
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
                Text = "CÃ i Ä‘áº·t hoÃ n táº¥t!",
                FontSize = 22,
                FontWeight = FontWeights.SemiBold,
                Foreground = Brushes.White,
                HorizontalAlignment = HorizontalAlignment.Center,
                Margin = new Thickness(0, 0, 0, 6)
            });

            _doneSubText = new TextBlock
            {
                Text = "ruaxbonz Zalo PC v25.2.2 Ä‘Ã£ sáºµn sÃ ng sá»­ dá»¥ng.",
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
                var btnLaunch = MakeCapsuleButton("Má»Ÿ ruaxbonz Zalo PC", true, 185, 40);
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
            var btnFinishClose = MakeCapsuleButton("ÄÃ³ng", uninstallMode, 110, 40);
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

    }
}

