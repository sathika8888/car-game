using System;
using System.IO;
using System.Drawing;
using System.Windows.Forms;
using Microsoft.Web.WebView2.WinForms;
using Microsoft.Web.WebView2.Core;

class RaceNight : Form {
    readonly WebView2 browser = new WebView2();
    [STAThread]
    static void Main(){
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.Run(new RaceNight());
    }
    RaceNight(){
        Text = "Race Night 3D  /  South Coast";
        ClientSize = new Size(1200, 720);
        MinimumSize = new Size(640, 420);
        StartPosition = FormStartPosition.CenterScreen;
        BackColor = Color.FromArgb(12,22,35);
        browser.Dock = DockStyle.Fill;
        browser.DefaultBackgroundColor = BackColor;
        Controls.Add(browser);
        Shown += Open;
    }
    async void Open(object sender,EventArgs args){
        try {
            string data = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"RaceNight3D","Profile");
            string file = Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"Game.html");
            if (!File.Exists(file)) throw new FileNotFoundException("Game.html is missing. Extract the entire ZIP first.");
            var env = await CoreWebView2Environment.CreateAsync(null,data);
            await browser.EnsureCoreWebView2Async(env);
            var core = browser.CoreWebView2;
            core.Settings.AreDefaultContextMenusEnabled = false;
            core.Settings.IsZoomControlEnabled = false;
            core.NewWindowRequested += (s,e) => {e.Handled=true;};
            core.NavigationStarting += (s,e) => {if(!new Uri(e.Uri).Equals(new Uri(file))) e.Cancel=true;};
            core.Navigate(new Uri(file).AbsoluteUri);
            browser.Focus();
        } catch (Exception ex) {
            MessageBox.Show("Please check WebView2 Runtime or open Game.html directly.\n"+ex.Message,"Race Night");
            Close();
        }
    }
}
