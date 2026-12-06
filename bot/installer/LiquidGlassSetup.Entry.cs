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

}
