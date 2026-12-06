; Trình cài đặt chuẩn hiện đại cho ruaxbonz Zalo PC v25.2.2
#define AppName "ruaxbonz Zalo PC"
#define AppVersion "25.2.2"
#define AppPublisher "ruaxbonz"
#define AppExeName "Zalo.exe"
#define SourceRoot "D:\zalopc\ruaxbonz"

[Setup]
AppId={{8E9A5C12-7D31-4B8F-9F1A-252200RUAXBONZ}
AppName={#AppName}
AppVersion={#AppVersion}
AppVerName={#AppName} {#AppVersion}
AppPublisher={#AppPublisher}
DefaultDirName={localappdata}\Programs\ruaxbonz
DefaultGroupName={#AppName}
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
AllowNoIcons=yes
OutputDir=D:\zalopc\ruaxbonz\bot\installer\out
OutputBaseFilename=ruaxbonz-Zalo-25.2.2-Setup
SetupIconFile=app.ico
UninstallDisplayIcon={app}\{#AppExeName}
UninstallDisplayName={#AppName} {#AppVersion}
WizardStyle=modern dynamic
WizardImageFile=wizard-side.bmp
WizardSmallImageFile=wizard-small.bmp
WizardImageFileDynamicDark=wizard-side.bmp
WizardSmallImageFileDynamicDark=wizard-small.bmp
WizardResizable=no
DisableWelcomePage=no
DisableDirPage=no
DisableReadyPage=no
CloseApplications=force
RestartApplications=no
Compression=lzma2/fast
SolidCompression=no
VersionInfoVersion=25.2.2.0
VersionInfoCompany={#AppPublisher}
VersionInfoProductName={#AppName}
VersionInfoDescription=Trình cài đặt ruaxbonz Zalo PC v25.2.2 (Turbo + Bot local)
VersionInfoCopyright=Copyright (c) 2026 ruaxbonz

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Messages]
SetupWindowTitle=Cài đặt {#AppName} {#AppVersion}
WelcomeLabel1=Chào mừng bạn đến với {#AppName}
WelcomeLabel2=Trình cài đặt sẽ cài đặt {#AppName} phiên bản {#AppVersion} (gồm giao diện mod ruaxbonz, Bot local /menu /info và chế độ Siêu mượt) vào máy tính của bạn.%n%nKhuyến nghị đóng Zalo PC đang chạy trước khi tiếp tục.
ButtonNext=Tiếp tục >
ButtonBack=< Quay lại
ButtonInstall=Cài đặt
ButtonCancel=Hủy
ButtonFinish=Hoàn tất
WizardSelectDir=Chọn thư mục cài đặt
SelectDirDesc=Bạn muốn cài đặt {#AppName} vào đâu?
SelectDirLabel3=Trình cài đặt sẽ cài đặt {#AppName} vào thư mục sau.
SelectDirBrowseLabel=Để tiếp tục, nhấn Tiếp tục. Nếu muốn chọn thư mục khác, nhấn Duyệt...
ButtonBrowse=Duyệt...
WizardSelectTasks=Chọn tác vụ bổ sung
SelectTasksDesc=Bạn muốn trình cài đặt thực hiện thêm tác vụ nào?
SelectTasksLabel2=Chọn các tùy chọn bên dưới rồi nhấn Tiếp tục:
WizardReady=Sẵn sàng cài đặt
ReadyLabel1=Trình cài đặt đã sẵn sàng cài {#AppName} lên máy tính của bạn.
ReadyLabel2a=Nhấn Cài đặt để bắt đầu, hoặc Quay lại nếu muốn thay đổi thiết lập.
WizardInstalling=Đang cài đặt...
InstallingLabel=Vui lòng chờ trong khi trình cài đặt sao chép {#AppName} vào máy tính của bạn.
FinishedHeadingLabel=Cài đặt hoàn tất!
FinishedLabelNoIcons={#AppName} đã được cài đặt thành công trên máy tính của bạn.
FinishedLabel={#AppName} đã được cài đặt thành công. Bạn có thể mở ứng dụng từ biểu tượng ngoài màn hình.
ClickFinish=Nhấn Hoàn tất để đóng trình cài đặt.

[Tasks]
Name: "desktopicon"; Description: "Tạo biểu tượng {#AppName} ngoài màn hình (Desktop)"; GroupDescription: "Biểu tượng:"

[Files]
Source: "{#SourceRoot}\Zalo.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "{#SourceRoot}\sl.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "{#SourceRoot}\Zalo.VisualElementsManifest.xml"; DestDir: "{app}"; Flags: ignoreversion
Source: "{#SourceRoot}\resources\*"; DestDir: "{app}\resources"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "{#SourceRoot}\Zalo-25.2.2\*"; DestDir: "{app}\Zalo-25.2.2"; Excludes: "resources\app.asar.bak,resources\app.asar.before-local-bot,*.pending"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{group}\{#AppName}"; Filename: "{app}\{#AppExeName}"
Name: "{group}\Gỡ cài đặt {#AppName}"; Filename: "{uninstallexe}"
Name: "{autodesktop}\{#AppName}"; Filename: "{app}\{#AppExeName}"; Tasks: desktopicon

[Run]
Filename: "{app}\{#AppExeName}"; Description: "Mở {#AppName} ngay bây giờ"; Flags: nowait postinstall skipifsilent
