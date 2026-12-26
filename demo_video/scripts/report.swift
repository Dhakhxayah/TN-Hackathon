import Foundation
import PDFKit
import AppKit

let document = PDFDocument(url: URL(fileURLWithPath: "recordings/case.pdf"))!
for index in 0..<document.pageCount {
    let page = document.page(at: index)!
    let text = page.string ?? ""
    print(text)
    if text.contains("Correlated accounts") {
        let image = page.thumbnail(of: NSSize(width: 1600, height: 2200), for: .mediaBox)
        let bitmap = NSBitmapImageRep(data: image.tiffRepresentation!)!
        try bitmap.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: "assets/report.png"))
    }
}
