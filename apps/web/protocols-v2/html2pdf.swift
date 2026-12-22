// HTML -> PDF silnikiem Safari (WebKit), gdy na Macu nie ma Chrome'a. Marginesy jak w @page przewodników.
// Użycie: swift html2pdf.swift wejscie.html wyjscie.pdf [wejscie2 wyjscie2 ...]
import AppKit
import WebKit
let mm = 72.0 / 25.4
final class P: NSObject, WKNavigationDelegate {
  var jobs: [(String, String)]
  let web = WKWebView(frame: NSRect(x: 0, y: 0, width: 180 * 72 / 25.4, height: 1000))
  let win = NSWindow(contentRect: NSRect(x: -3000, y: -3000, width: 600, height: 1000), styleMask: [.borderless], backing: .buffered, defer: false)
  init(_ j: [(String, String)]) { jobs = j; super.init(); web.navigationDelegate = self; win.contentView = web }
  func next() {
    guard let j = jobs.first else { exit(0) }
    let u = URL(fileURLWithPath: j.0)
    web.loadFileURL(u, allowingReadAccessTo: u.deletingLastPathComponent())
  }
  func webView(_ w: WKWebView, didFinish n: WKNavigation!) {
    w.callAsyncJavaScript("await document.fonts.ready; return [...document.fonts].filter(f=>f.status==='loaded').length", arguments: [:], in: nil, in: .page) { r in
      print("fonty:", r)
      DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) { self.save() }
    }
  }
  func save() {
    let i = NSPrintInfo()
    i.paperSize = NSSize(width: 210 * mm, height: 297 * mm)
    i.topMargin = 14 * mm; i.bottomMargin = 16 * mm; i.leftMargin = 15 * mm; i.rightMargin = 15 * mm
    i.horizontalPagination = .fit; i.verticalPagination = .automatic
    i.isHorizontallyCentered = false; i.isVerticallyCentered = false
    i.jobDisposition = .save
    i.dictionary()[NSPrintInfo.AttributeKey.jobSavingURL] = URL(fileURLWithPath: jobs[0].1)
    let op = web.printOperation(with: i)
    op.showsPrintPanel = false; op.showsProgressPanel = false
    op.view?.frame = NSRect(x: 0, y: 0, width: 180 * mm, height: 267 * mm)
    op.runModal(for: win, delegate: self, didRun: #selector(done(_:ok:ctx:)), contextInfo: nil)
  }
  @objc func done(_ o: NSPrintOperation, ok: Bool, ctx: UnsafeMutableRawPointer?) { print(ok ? "✓" : "✗", jobs[0].1); jobs.removeFirst(); next() }
}
let a = Array(CommandLine.arguments.dropFirst())
let app = NSApplication.shared
app.setActivationPolicy(.accessory)
let p = P(stride(from: 0, to: a.count - 1, by: 2).map { (a[$0], a[$0 + 1]) })
p.next()
DispatchQueue.main.asyncAfter(deadline: .now() + 60) { print("timeout"); exit(1) }
app.run()
