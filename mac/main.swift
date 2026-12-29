// Ma journée pour Mac : une fenêtre et un menu natifs en verre autour de l'appli en ligne.
// Même adresse que le site, donc même compte et mêmes données. La dernière version reçue est gardée pour l'ouverture sans connexion.
import AppKit
import SwiftUI
import WebKit
import UniformTypeIdentifiers

let site = URL(string: "https://andrea-ai992.github.io/ma-journee/")!
func estSite(_ u: URL?) -> Bool { u?.scheme == "https" && u?.host == site.host && (u?.path ?? "").hasPrefix("/ma-journee") }
func estWhoop(_ u: URL?) -> Bool { u?.scheme == "https" && (u?.host == "whoop.com" || (u?.host ?? "").hasSuffix(".whoop.com")) }

// MARK: - Copie de l'appli gardée sur le Mac

enum Copie {
    static let dossier = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        .appendingPathComponent("Ma journée", isDirectory: true)
    static var fichier: URL { dossier.appendingPathComponent("page.html") }

    static func bonne(_ t: String) -> Bool {
        t.contains("const VER='") && t.trimmingCharacters(in: .whitespacesAndNewlines).hasSuffix("</html>")
    }
    static func lire() -> String {
        if let t = try? String(contentsOf: fichier, encoding: .utf8), bonne(t) { return t }
        // Livrée avec l'appli : permet la toute première ouverture sans Internet.
        return Bundle.main.url(forResource: "page", withExtension: "html").flatMap { try? String(contentsOf: $0, encoding: .utf8) } ?? ""
    }
    static func rafraichir() {
        let q = URLRequest(url: site, cachePolicy: .reloadRevalidatingCacheData, timeoutInterval: 20)
        URLSession.shared.dataTask(with: q) { d, r, _ in
            guard (r as? HTTPURLResponse)?.statusCode == 200, estSite(r?.url), let d, let t = String(data: d, encoding: .utf8), bonne(t) else { return }
            try? FileManager.default.createDirectory(at: dossier, withIntermediateDirectories: true)
            try? d.write(to: fichier, options: .atomic)
        }.resume()
    }
}

// MARK: - Menu de gauche

struct Onglet: Identifiable, Equatable { let id: String; let nom: String; let on: Bool }

final class Etat: ObservableObject {
    @Published var onglets: [Onglet] = []
    @Published var sync = ""
    @Published var ailleurs = false
    var va: (String) -> Void = { _ in }
    var retour: () -> Void = {}
}

struct Menu: View {
    @ObservedObject var e: Etat
    static let images = ["tab:home": "house", "tab:agenda": "calendar", "tab:sport": "dumbbell", "tab:hab": "checklist",
                         "tab:bilan": "chart.bar", "tab:reg": "slider.horizontal.3"]

    var body: some View {
        VStack(alignment: .leading, spacing: 3) {
            Text("Ma journée").font(.system(size: 21, weight: .bold)).padding(.leading, 12).padding(.bottom, 12)
            if e.ailleurs {
                Button { e.retour() } label: { Label("Revenir à Ma journée", systemImage: "chevron.left").frame(maxWidth: .infinity) }
                    .controlSize(.large)
                Spacer()
            } else {
                ForEach(e.onglets.filter { $0.id != "tab:reg" }) { ligne($0) }
                Spacer()
                ForEach(e.onglets.filter { $0.id == "tab:reg" }) { ligne($0) }
                if !e.sync.isEmpty {
                    Button { e.va("data") } label: {
                        Text(e.sync).font(.system(size: 12)).foregroundStyle(.secondary).multilineTextAlignment(.leading)
                            .frame(maxWidth: .infinity, alignment: .leading).padding(.horizontal, 12).padding(.vertical, 6).contentShape(Rectangle())
                    }.buttonStyle(.plain)
                }
            }
        }
        .padding(.horizontal, 10).padding(.top, 50).padding(.bottom, 10)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }

    func ligne(_ o: Onglet) -> some View {
        Button { e.va(o.id) } label: {
            HStack(spacing: 11) {
                Image(systemName: Self.images[o.id] ?? "circle").font(.system(size: 15, weight: .medium)).frame(width: 22)
                Text(o.nom).font(.system(size: 14, weight: o.on ? .semibold : .medium))
                Spacer(minLength: 0)
            }
            .foregroundStyle(o.on ? Color.primary : Color.primary.opacity(0.72))
            .padding(.horizontal, 11).frame(height: 38).contentShape(Rectangle())
            .background { if o.on { RoundedRectangle(cornerRadius: 12, style: .continuous).fill(.white.opacity(0.62)) } }
        }
        .buttonStyle(.plain)
        .accessibilityAddTraits(o.on ? .isSelected : [])
    }
}

/// Le panneau de gauche : Liquid Glass à partir de macOS 26, flou classique avant.
func panneau(_ v: NSView) -> NSView {
    if #available(macOS 26.0, *) {
        let g = NSGlassEffectView()
        g.cornerRadius = 20
        g.contentView = v
        return g
    }
    let f = NSVisualEffectView()
    f.material = .sidebar; f.blendingMode = .withinWindow; f.state = .active
    f.wantsLayer = true; f.layer?.cornerRadius = 20; f.layer?.cornerCurve = .continuous; f.layer?.masksToBounds = true
    v.translatesAutoresizingMaskIntoConstraints = false
    f.addSubview(v)
    NSLayoutConstraint.activate([v.leadingAnchor.constraint(equalTo: f.leadingAnchor), v.trailingAnchor.constraint(equalTo: f.trailingAnchor),
                                 v.topAnchor.constraint(equalTo: f.topAnchor), v.bottomAnchor.constraint(equalTo: f.bottomAnchor)])
    return f
}

/// Des couleurs douces derrière la page, pour que le verre ait quelque chose à laisser passer même sur un fond d'écran gris.
final class Couleurs: NSView {
    override var isFlipped: Bool { true }
    override func draw(_ r: NSRect) {
        NSColor(srgbRed: 0.94, green: 0.94, blue: 0.965, alpha: 0.42).setFill(); bounds.fill()
        for (x, y, c) in [(0.05, 0.08, NSColor(srgbRed: 1, green: 0.48, blue: 0.27, alpha: 0.30)),
                          (0.95, 0.05, NSColor(srgbRed: 1, green: 0.77, blue: 0.19, alpha: 0.26)),
                          (0.10, 1.00, NSColor(srgbRed: 0.18, green: 0.44, blue: 0.91, alpha: 0.24)),
                          (0.92, 0.95, NSColor(srgbRed: 0.55, green: 0.36, blue: 0.94, alpha: 0.24))] {
            let p = NSPoint(x: bounds.width * x, y: bounds.height * y)
            NSGradient(starting: c, ending: c.withAlphaComponent(0))?
                .draw(fromCenter: p, radius: 0, toCenter: p, radius: max(bounds.width, bounds.height) * 0.55, options: [])
        }
    }
    override func setFrameSize(_ s: NSSize) { super.setFrameSize(s); needsDisplay = true }
}

/// La page va jusqu'en haut de la fenêtre, sous la barre de titre.
final class Page: WKWebView {
    override var safeAreaInsets: NSEdgeInsets { NSEdgeInsets() }
}

// MARK: - Appli

final class Appli: NSObject, NSApplicationDelegate, NSWindowDelegate, NSToolbarDelegate, WKNavigationDelegate, WKUIDelegate, WKDownloadDelegate, WKScriptMessageHandler {
    let etat = Etat()
    var fenetre: NSWindow!
    var page: Page!
    var bord: NSLayoutConstraint!
    var telecharges: [ObjectIdentifier: URL] = [:]
    let ajout = NSToolbarItem.Identifier("ajout"), voix = NSToolbarItem.Identifier("voix")

    func applicationDidFinishLaunching(_ n: Notification) {
        NSApp.mainMenu = menus()
        NSApp.appearance = NSAppearance(named: .aqua)   // Ma journée n'existe qu'en clair.

        let c = WKWebViewConfiguration()
        c.websiteDataStore = .default()
        c.applicationNameForUserAgent = "Version/26.0 Safari/605.1.15"
        if let j = texte("pont", "js"), let v = texte("verre", "css"), let d = try? JSONEncoder().encode(v), let s = String(data: d, encoding: .utf8) {
            c.userContentController.addUserScript(WKUserScript(source: j.replacingOccurrences(of: "__VERRE__", with: s), injectionTime: .atDocumentStart, forMainFrameOnly: true))
        }
        c.userContentController.add(self, name: "mac")
        page = Page(frame: .zero, configuration: c)
        page.navigationDelegate = self
        page.uiDelegate = self
        page.setValue(false, forKey: "drawsBackground")

        etat.va = { [weak self] a in self?.va(a) }
        etat.retour = { [weak self] in self?.ouvrir() }

        fenetre = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1280, height: 840),
                           styleMask: [.titled, .closable, .miniaturizable, .resizable, .fullSizeContentView], backing: .buffered, defer: false)
        fenetre.title = "Ma journée"
        fenetre.titleVisibility = .hidden
        fenetre.titlebarAppearsTransparent = true
        fenetre.titlebarSeparatorStyle = .none
        fenetre.isReleasedWhenClosed = false
        fenetre.minSize = NSSize(width: 1000, height: 620)
        fenetre.isOpaque = false
        fenetre.backgroundColor = .clear
        fenetre.delegate = self
        let barre = NSToolbar(identifier: "barre")
        barre.delegate = self; barre.displayMode = .iconOnly; barre.allowsUserCustomization = false
        fenetre.toolbar = barre
        fenetre.toolbarStyle = .unified

        let fond = NSVisualEffectView()
        fond.material = .underWindowBackground; fond.blendingMode = .behindWindow; fond.state = .active
        let gauche = panneau(NSHostingView(rootView: Menu(e: etat).ignoresSafeArea()))
        let couleurs = Couleurs()
        for v in [couleurs, page!, gauche] { v.translatesAutoresizingMaskIntoConstraints = false; fond.addSubview(v) }
        bord = page.leadingAnchor.constraint(equalTo: fond.leadingAnchor)
        NSLayoutConstraint.activate([
            couleurs.leadingAnchor.constraint(equalTo: fond.leadingAnchor), couleurs.trailingAnchor.constraint(equalTo: fond.trailingAnchor),
            couleurs.topAnchor.constraint(equalTo: fond.topAnchor), couleurs.bottomAnchor.constraint(equalTo: fond.bottomAnchor),
            bord, page.trailingAnchor.constraint(equalTo: fond.trailingAnchor),
            page.topAnchor.constraint(equalTo: fond.topAnchor), page.bottomAnchor.constraint(equalTo: fond.bottomAnchor),
            gauche.leadingAnchor.constraint(equalTo: fond.leadingAnchor, constant: 8), gauche.widthAnchor.constraint(equalToConstant: 226),
            gauche.topAnchor.constraint(equalTo: fond.topAnchor, constant: 8), gauche.bottomAnchor.constraint(equalTo: fond.bottomAnchor, constant: -8),
        ])
        fenetre.contentView = fond
        fenetre.center()
        fenetre.setFrameAutosaveName("principale")
        fenetre.makeKeyAndOrderFront(nil)
        fenetre.makeFirstResponder(page)

        #if ESSAI
        Essai.preparer(self) { self.ouvrir() }
        #else
        ouvrir()
        Copie.rafraichir()
        Timer.scheduledTimer(withTimeInterval: 3600, repeats: true) { _ in Copie.rafraichir() }
        #endif
    }

    func texte(_ n: String, _ x: String) -> String? { Bundle.main.url(forResource: n, withExtension: x).flatMap { try? String(contentsOf: $0, encoding: .utf8) } }

    /// S'ouvre tout de suite avec la copie du Mac. La page compare ensuite sa version à celle en ligne et se recharge seule.
    func ouvrir() { page.loadSimulatedRequest(URLRequest(url: site), responseHTML: Copie.lire()) }
    func va(_ a: String) { if !etat.ailleurs { page.evaluateJavaScript("window.__mac&&__mac('\(a)')", completionHandler: nil) } }

    /// En revenant sur l'appli, elle va chercher tout de suite ce qui a changé sur l'iPhone ou le site (sinon, une fois par minute).
    var dernier = Date.distantPast
    func applicationDidBecomeActive(_ n: Notification) {
        guard page != nil, !etat.ailleurs, Date().timeIntervalSince(dernier) > 10 else { return }
        dernier = Date()
        page.evaluateJavaScript("navigator.onLine&&dispatchEvent(new Event('online'))", completionHandler: nil)
    }

    func applicationShouldHandleReopen(_ s: NSApplication, hasVisibleWindows v: Bool) -> Bool { if !v { fenetre.makeKeyAndOrderFront(nil) }; return true }
    func applicationSupportsSecureRestorableState(_ a: NSApplication) -> Bool { true }

    // Messages de la page
    func userContentController(_ u: WKUserContentController, didReceive m: WKScriptMessage) {
        guard m.frameInfo.isMainFrame, m.frameInfo.securityOrigin.host == site.host, let o = m.body as? [String: Any] else { return }
        let cache = o["cache"] as? Bool ?? false
        let l = (o["menu"] as? [[String: Any]] ?? []).compactMap { x -> Onglet? in
            guard let a = x["a"] as? String, let n = x["nom"] as? String else { return nil }
            return Onglet(id: a, nom: n, on: x["on"] as? Bool ?? false)
        }
        etat.onglets = cache ? [] : l
        etat.sync = cache ? "" : (o["sync"] as? String ?? "")
    }

    // Navigation : le site et la connexion Whoop restent ici, le reste s'ouvre dans le navigateur.
    func webView(_ w: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler d: @escaping (WKNavigationActionPolicy) -> Void) {
        let u = a.request.url
        if a.shouldPerformDownload || u?.scheme == "blob" { return d(.download) }
        guard a.targetFrame?.isMainFrame ?? true else { return d(.allow) }
        if a.targetFrame != nil, estSite(u) || estWhoop(u) || u?.scheme == "about" || etat.ailleurs { return d(.allow) }
        dehors(u); d(.cancel)
    }
    func dehors(_ u: URL?) { if let u, ["https", "http", "mailto"].contains(u.scheme ?? "") { NSWorkspace.shared.open(u) } }
    func webView(_ w: WKWebView, createWebViewWith c: WKWebViewConfiguration, for a: WKNavigationAction, windowFeatures f: WKWindowFeatures) -> WKWebView? {
        dehors(a.request.url); return nil
    }
    func webView(_ w: WKWebView, didCommit n: WKNavigation!) {
        let loin = !estSite(w.url)
        etat.ailleurs = loin
        bord.constant = loin ? 242 : 0
        w.setValue(loin, forKey: "drawsBackground")
    }
    func webView(_ w: WKWebView, didFailProvisionalNavigation n: WKNavigation!, withError e: Error) {
        // Sans réseau, un rechargement échoue : la copie du Mac prend le relais.
        let c = (e as NSError).code
        if c != NSURLErrorCancelled, c != 102, (e as NSError).domain == NSURLErrorDomain { ouvrir() }
    }
    func webViewWebContentProcessDidTerminate(_ w: WKWebView) { ouvrir() }

    // Téléchargements : image de l'année, rappels pour le Calendrier
    func webView(_ w: WKWebView, navigationAction a: WKNavigationAction, didBecome d: WKDownload) { d.delegate = self }
    func webView(_ w: WKWebView, navigationResponse r: WKNavigationResponse, didBecome d: WKDownload) { d.delegate = self }
    func download(_ d: WKDownload, decideDestinationUsing r: URLResponse, suggestedFilename n: String, completionHandler f: @escaping (URL?) -> Void) {
        let dos = FileManager.default.urls(for: .downloadsDirectory, in: .userDomainMask)[0]
        let nom = (n as NSString).lastPathComponent as NSString
        var u = dos.appendingPathComponent(nom as String), i = 2
        while FileManager.default.fileExists(atPath: u.path) {
            u = dos.appendingPathComponent("\(nom.deletingPathExtension) \(i)").appendingPathExtension(nom.pathExtension); i += 1
        }
        telecharges[ObjectIdentifier(d)] = u
        f(u)
    }
    func downloadDidFinish(_ d: WKDownload) {
        guard let u = telecharges.removeValue(forKey: ObjectIdentifier(d)) else { return }
        #if !ESSAI
        if u.pathExtension == "ics" { NSWorkspace.shared.open(u) } else { NSWorkspace.shared.activateFileViewerSelecting([u]) }
        #endif
    }

    // Micro : seulement pour Ma journée. macOS demande quand même l'accord de la personne.
    func webView(_ w: WKWebView, requestMediaCapturePermissionFor o: WKSecurityOrigin, initiatedByFrame f: WKFrameInfo, type: WKMediaCaptureType, decisionHandler d: @escaping (WKPermissionDecision) -> Void) {
        d(o.host == site.host && f.isMainFrame && type == .microphone ? .grant : .deny)
    }

    // Fenêtres de la page
    func alerte(_ m: String, _ b: [String]) -> NSAlert { let a = NSAlert(); a.messageText = m; b.forEach { a.addButton(withTitle: $0) }; return a }
    func webView(_ w: WKWebView, runJavaScriptAlertPanelWithMessage m: String, initiatedByFrame f: WKFrameInfo, completionHandler d: @escaping () -> Void) {
        alerte(m, ["OK"]).beginSheetModal(for: fenetre) { _ in d() }
    }
    func webView(_ w: WKWebView, runJavaScriptConfirmPanelWithMessage m: String, initiatedByFrame f: WKFrameInfo, completionHandler d: @escaping (Bool) -> Void) {
        alerte(m, ["OK", "Annuler"]).beginSheetModal(for: fenetre) { d($0 == .alertFirstButtonReturn) }
    }
    func webView(_ w: WKWebView, runOpenPanelWith p: WKOpenPanelParameters, initiatedByFrame f: WKFrameInfo, completionHandler d: @escaping ([URL]?) -> Void) {
        let o = NSOpenPanel(); o.allowsMultipleSelection = p.allowsMultipleSelection
        o.beginSheetModal(for: fenetre) { d($0 == .OK ? o.urls : nil) }
    }

    // Barre du haut
    func toolbarDefaultItemIdentifiers(_ t: NSToolbar) -> [NSToolbarItem.Identifier] { [.flexibleSpace, voix, ajout] }
    func toolbarAllowedItemIdentifiers(_ t: NSToolbar) -> [NSToolbarItem.Identifier] { [.flexibleSpace, voix, ajout] }
    func toolbar(_ t: NSToolbar, itemForItemIdentifier i: NSToolbarItem.Identifier, willBeInsertedIntoToolbar f: Bool) -> NSToolbarItem? {
        guard i == ajout || i == voix else { return nil }
        let x = NSToolbarItem(itemIdentifier: i), micro = i == voix
        x.label = micro ? "Parler" : "Ajouter"
        x.toolTip = micro ? "Parler à mes agents (⌘P)" : "Ajout rapide (⌘N)"
        x.isBordered = true
        x.image = NSImage(systemSymbolName: micro ? "mic" : "plus", accessibilityDescription: micro ? "Parler à mes agents" : "Ajouter")
        x.target = self; x.action = micro ? #selector(parler) : #selector(ajouter)
        return x
    }

    // Menus
    @objc func ajouter() { va("vite") }
    @objc func parler() { va("voix") }
    @objc func onglet(_ s: NSMenuItem) { if let a = s.representedObject as? String { va(a) } }
    @objc func recharger() { ouvrir(); Copie.rafraichir() }

    func menus() -> NSMenu {
        let m = NSMenu()
        func groupe(_ t: String, _ l: [NSMenuItem]) -> NSMenu {
            let i = NSMenuItem(), s = NSMenu(title: t); l.forEach(s.addItem); i.submenu = s; m.addItem(i); return s
        }
        func it(_ t: String, _ a: Selector?, _ k: String = "", _ mod: NSEvent.ModifierFlags = .command, _ cible: AnyObject? = nil, _ r: String? = nil) -> NSMenuItem {
            let i = NSMenuItem(title: t, action: a, keyEquivalent: k); i.keyEquivalentModifierMask = mod; i.target = cible; i.representedObject = r; return i
        }
        let o = #selector(onglet(_:))
        _ = groupe("Ma journée", [it("À propos de Ma journée", #selector(NSApplication.orderFrontStandardAboutPanel(_:))), .separator(),
            it("Réglages…", o, ",", .command, self, "tab:reg"), .separator(),
            it("Masquer Ma journée", #selector(NSApplication.hide(_:)), "h"), it("Masquer les autres", #selector(NSApplication.hideOtherApplications(_:)), "h", [.command, .option]),
            it("Tout afficher", #selector(NSApplication.unhideAllApplications(_:))), .separator(), it("Quitter Ma journée", #selector(NSApplication.terminate(_:)), "q")])
        _ = groupe("Fichier", [it("Ajout rapide", #selector(ajouter), "n", .command, self), it("Parler à mes agents", #selector(parler), "p", .command, self), .separator(), it("Fermer", #selector(NSWindow.performClose(_:)), "w")])
        _ = groupe("Édition", [it("Annuler", Selector(("undo:")), "z"), it("Rétablir", Selector(("redo:")), "z", [.command, .shift]), .separator(),
            it("Couper", #selector(NSText.cut(_:)), "x"), it("Copier", #selector(NSText.copy(_:)), "c"), it("Coller", #selector(NSText.paste(_:)), "v"),
            it("Tout sélectionner", #selector(NSText.selectAll(_:)), "a")])
        _ = groupe("Présentation", ["home:Accueil", "agenda:Agenda", "sport:Sport", "hab:Habitudes", "bilan:Bilan"].enumerated().map { n, x in
            let p = x.split(separator: ":"); return it(String(p[1]), o, "\(n + 1)", .command, self, "tab:\(p[0])")
        } + [.separator(), it("Recharger", #selector(recharger), "r", .command, self), it("Plein écran", #selector(NSWindow.toggleFullScreen(_:)), "f", [.command, .control])])
        NSApp.windowsMenu = groupe("Fenêtre", [it("Placer dans le Dock", #selector(NSWindow.performMiniaturize(_:)), "m"), it("Réduire/agrandir", #selector(NSWindow.performZoom(_:)))])
        return m
    }
}

let appli = Appli()
NSApplication.shared.setActivationPolicy(.regular)
NSApplication.shared.delegate = appli
NSApplication.shared.activate(ignoringOtherApps: true)
NSApplication.shared.run()
