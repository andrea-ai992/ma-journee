// Essais automatiques, compilés seulement par le workflow. Rien de ceci n'est dans l'appli livrée.
import AppKit
import WebKit

enum Essai {
    static var rates = 0
    static let env = ProcessInfo.processInfo.environment
    static func ok(_ c: Bool, _ t: String) { print((c ? "ok   " : "RATE ") + t); fflush(stdout); if !c { rates += 1 } }
    static func pause(_ s: Double) async { try? await Task.sleep(nanoseconds: UInt64(s * 1e9)) }
    @MainActor static func js(_ p: WKWebView, _ s: String) async -> String { String(describing: (try? await p.evaluateJavaScript(s)) ?? "nil") }
    static func photo(_ n: String) {
        let p = Process(); p.launchPath = "/usr/sbin/screencapture"; p.arguments = ["-x", env["MJ_PHOTOS"]! + "/\(n).png"]
        try? p.run(); p.waitUntilExit()
    }

    static func preparer(_ a: Appli, _ suite: @escaping () -> Void) {
        let hors = env["MJ_HORS_LIGNE"] == "1"
        if let u = env["MJ_DONNEES"], let s = try? String(contentsOfFile: u, encoding: .utf8) {
            a.page.configuration.userContentController.addUserScript(WKUserScript(source: s, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        }
        let part = { suite(); Task { @MainActor in await hors ? horsLigne(a) : enLigne(a); print(rates == 0 ? "TOUT EST BON" : "\(rates) RATE(S)"); fflush(stdout); exit(rates == 0 ? 0 : 1) } }
        guard hors else { _ = part(); return }
        WKContentRuleListStore.default().compileContentRuleList(forIdentifier: "coupe", encodedContentRuleList: #"[{"trigger":{"url-filter":".*"},"action":{"type":"block"}}]"#) { l, e in
            if let l { a.page.configuration.userContentController.add(l) }
            ok(l != nil, "réseau coupé"); _ = part()
        }
    }

    @MainActor static func enLigne(_ a: Appli) async {
        let p = a.page!
        await pause(5)
        NSRunningApplication.current.activate(options: [.activateAllWindows]); await pause(1); print("app active", NSApp.isActive); print("macOS", ProcessInfo.processInfo.operatingSystemVersionString)
        ok(a.etat.onglets.map(\.nom) == ["Accueil", "Agenda", "Sport", "Habitudes", "Bilan", "Réglages"], "menu natif rempli par la page")
        ok(await js(p, "location.origin") == "https://andrea-ai992.github.io", "même adresse que le site")
        ok(await js(p, "matchMedia('(min-width:1000px)').matches").contains("1"), "mise en page ordinateur")
        ok(await js(p, "getComputedStyle(document.querySelector('.wg.wo')).backgroundColor").contains("0.6"), "tuiles en verre")
        print("hauteur page/fenêtre", await js(p, "innerHeight"), a.fenetre.frame.height)
        photo("1-accueil")
        for (n, t) in ["agenda", "sport", "hab", "bilan", "reg"].enumerated() {
            a.va("tab:" + t); await pause(1.2); photo("\(n + 2)-\(t)")
            ok(a.etat.onglets.first { $0.on }?.id == "tab:" + t, "onglet " + t)
        }
        ok(await js(p, "document.getElementById('v').innerText").contains("Prête sans connexion"), "Réglages : prête sans connexion")
        a.ajouter(); await pause(1.2); photo("7-ajout")
        ok(await js(p, "document.getElementById('dlg').open").contains("1"), "ajout rapide ouvert par le bouton natif")
        _ = await js(p, "{const f=document.querySelector('dialog form');f.elements.q.value='Essai Mac demain 15h';f.elements.q.dispatchEvent(new Event('input',{bubbles:true}));f.requestSubmit()}")
        await pause(1)
        ok(await js(p, "localStorage.getItem('ma-journee-v1')").contains("Essai Mac"), "ajout enregistré")
        a.parler(); await pause(1.2); photo("7b-voix")
        ok(await js(p, "!!document.querySelector('#dlg[open] .vx')").contains("1"), "micro : la conversation s'ouvre")
        ok(await js(p, "isSecureContext&&!!navigator.mediaDevices&&!!navigator.mediaDevices.getUserMedia").contains("1"), "micro disponible dans l'appli")
        print("dictée du système", await js(p, "typeof webkitSpeechRecognition"))
        a.va("tab:home"); await pause(1)
        // Le vrai site répond, et la page se recharge depuis Internet.
        ok(await js(p, "1") == "1", "page vivante")
        p.reload(); await pause(5)
        ok(a.etat.onglets.count == 6 && !a.etat.ailleurs, "rechargement depuis Internet")
        ok(await js(p, "localStorage.getItem('ma-journee-v1')").contains("Essai Mac"), "données toujours là après rechargement")
        Copie.rafraichir(); await pause(4)
        ok(FileManager.default.fileExists(atPath: Copie.fichier.path), "dernière version gardée sur le Mac")
        _ = await js(p, "{const l=document.createElement('a');l.href=URL.createObjectURL(new Blob(['x'],{type:'text/calendar'}));l.download='essai-ma-journee.ics';document.body.append(l);l.click()}")
        await pause(2)
        ok(FileManager.default.fileExists(atPath: NSHomeDirectory() + "/Downloads/essai-ma-journee.ics"), "téléchargement")
        // Aller chez Whoop puis revenir
        _ = await js(p, "location.href='https://api.prod.whoop.com/oauth/oauth2/auth'"); await pause(6)
        ok(a.etat.ailleurs, "Whoop s'ouvre dans l'appli"); print("adresse", p.url?.host ?? "-"); photo("8-whoop")
        a.etat.retour(); await pause(3)
        ok(!a.etat.ailleurs && a.etat.onglets.count == 6, "retour à Ma journée")
        photo("9-retour")
        // Sans les textes d'autorisation, macOS fermerait l'appli ici.
        _ = await js(p, "navigator.mediaDevices.getUserMedia({audio:true}).catch(()=>{}),1"); await pause(4)
        ok(a.etat.onglets.count == 6, "toucher au micro ne ferme pas l'appli")
    }

    @MainActor static func horsLigne(_ a: Appli) async {
        let p = a.page!
        await pause(5)
        ok(a.etat.onglets.count == 6, "s'ouvre sans réseau")
        ok(await js(p, "localStorage.getItem('ma-journee-v1')").contains("Essai Mac"), "données retrouvées après fermeture de l'appli")
        p.reload(); await pause(4)
        ok(a.etat.onglets.count == 6 && !a.etat.ailleurs, "rechargement sans réseau : la copie prend le relais")
        a.va("tab:agenda"); await pause(1); photo("10-hors-ligne")
        ok(a.etat.onglets.first { $0.on }?.id == "tab:agenda", "utilisable sans réseau")
    }
}
