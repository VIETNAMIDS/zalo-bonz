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

        private void EnableAcrylicBlur()
        {
            try
            {
                var hwnd = new WindowInteropHelper(this).Handle;
                var source = PresentationSource.FromVisual(this);
                double dpiX = source != null && source.CompositionTarget != null ? source.CompositionTarget.TransformToDevice.M11 : 1.0;
                double dpiY = source != null && source.CompositionTarget != null ? source.CompositionTarget.TransformToDevice.M22 : 1.0;

                int w = (int)Math.Round(Width * dpiX);
                int h = (int)Math.Round(Height * dpiY);
                int rx = (int)Math.Round(48 * dpiX);
                int ry = (int)Math.Round(48 * dpiY);
                IntPtr rgn = CreateRoundRectRgn(0, 0, w + 1, h + 1, rx, ry);
                if (rgn != IntPtr.Zero) SetWindowRgn(hwnd, rgn, true);

                int cornerPref = 2;
                DwmSetWindowAttribute(hwnd, 33, ref cornerPref, sizeof(int));

                var accent = new AccentPolicy
                {
                    AccentState = AccentState.ACCENT_ENABLE_ACRYLICBLURBEHIND,
                    AccentFlags = 2,
                    GradientColor = 0x55101828
                };
                int size = Marshal.SizeOf(accent);
                IntPtr ptr = Marshal.AllocHGlobal(size);
                try
                {
                    Marshal.StructureToPtr(accent, ptr, false);
                    var data = new WindowCompositionAttributeData
                    {
                        Attribute = 19,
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
                ToolTip = isClose ? "ÄÃ³ng" : "Thu nhá»",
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
    }
}

