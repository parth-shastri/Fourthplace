// Separate the main object from the background of each photograph.
//
// Usage: swift scripts/cut-out-photos.swift <output directory> <photograph> ...
//
// Needs macOS 14 or later. Pass the output directory to
// `build-layered-assets.py` to write the WebP files for the website.

import Foundation
import Vision
import CoreImage
let a = CommandLine.arguments
let ctx = CIContext()
for p in a.dropFirst(2) {
  let u = URL(fileURLWithPath: p)
  guard let ci = CIImage(contentsOf: u) else { print("load fail", p); continue }
  let h = VNImageRequestHandler(ciImage: ci)
  let r = VNGenerateForegroundInstanceMaskRequest()
  do {
    try h.perform([r])
    guard let o = r.results?.first else { print("none", p); continue }
    let n = u.deletingPathExtension().lastPathComponent
    print(n, o.allInstances.count)
    let b = try o.generateMaskedImage(ofInstances: o.allInstances, from: h, croppedToInstancesExtent: false)
    let out = URL(fileURLWithPath: a[1] + "/" + n + ".png")
    try ctx.writePNGRepresentation(of: CIImage(cvPixelBuffer: b), to: out, format: .RGBA8, colorSpace: CGColorSpace(name: CGColorSpace.sRGB)!)
  } catch { print("err", p, error) }
}
