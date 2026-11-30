import Foundation
import AppKit

/// Installs the newer LIVE studio beside this app. The original history, agent
/// exchange and export workflows remain available in Content Studio.
enum DesktopStudioMigration {
    static let prefix = "zenwave-studio-v"
    #if arch(arm64)
    static let architecture = "arm64"
    #else
    static let architecture = "x64"
    #endif
    static let assetName = "ZenWave-Studio-Mac-\(architecture).zip"
    static let target = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Applications/ZenWave Studio.app")
    static func select(_ releases: [StudioRelease]) -> (StudioRelease, StudioReleaseAsset)? {
        releases.filter { !$0.draft && !$0.prerelease && $0.tag_name.hasPrefix(prefix) && StudioVersion(String($0.tag_name.dropFirst(prefix.count))) != nil }
            .sorted { StudioVersion(String($0.tag_name.dropFirst(prefix.count)))! > StudioVersion(String($1.tag_name.dropFirst(prefix.count)))! }
            .compactMap { release -> (StudioRelease, StudioReleaseAsset)? in
                guard release.html_url.absoluteString == "https://github.com/\(StudioUpdateClient.repository)/releases/tag/\(release.tag_name)",
                      let asset = release.assets.first(where: { $0.name == assetName && $0.state == "uploaded" && $0.size > 0 && $0.size <= 600 * 1024 * 1024 && $0.digest?.range(of: "^sha256:[A-Fa-f0-9]{64}$", options: .regularExpression) != nil && $0.browser_download_url.absoluteString == "https://github.com/\(StudioUpdateClient.repository)/releases/download/\(release.tag_name)/\(assetName)" }) else { return nil }
                return (release, asset)
            }.first
    }
    static func validateEntries(_ names: [String]) throws {
        guard !names.isEmpty, names.count <= 30_000, names.allSatisfy({ $0.hasPrefix("ZenWave Studio.app/") && !$0.contains("\\") && !$0.split(separator: "/").contains("..") }) else {
            throw StudioError.message("The LIVE studio archive has an unexpected layout.")
        }
    }
    static func hasDesktopUpdater(_ version: String) throws -> Bool {
        guard let installed = StudioVersion(version) else { throw StudioError.message("The installed ZenWave Studio version is unrecognized. Use View releases to install it manually.") }
        return installed >= StudioVersion("0.3.0")!
    }
    static func install() async throws -> URL {
        if FileManager.default.fileExists(atPath: target.path) {
            guard let info = NSDictionary(contentsOf: target.appendingPathComponent("Contents/Info.plist")), info["CFBundleIdentifier"] as? String == "com.zenwave.contentstudio.desktop" else { throw StudioError.message("A different app already uses ~/Applications/ZenWave Studio.app. Move it before installing.") }
            if try hasDesktopUpdater(info["CFBundleShortVersionString"] as? String ?? "") { return target }
            guard NSRunningApplication.runningApplications(withBundleIdentifier: "com.zenwave.contentstudio.desktop").isEmpty else { throw StudioError.message("Close the older ZenWave Studio app before upgrading it. Its saved sessions and stories will be preserved.") }
        }
        var request = URLRequest(url: URL(string: "https://api.github.com/repos/\(StudioUpdateClient.repository)/releases?per_page=100")!)
        request.setValue("application/vnd.github+json", forHTTPHeaderField: "Accept"); request.setValue("ZenWave-Content-Studio", forHTTPHeaderField: "User-Agent"); request.timeoutInterval = 30
        let (data, response) = try await URLSession.shared.data(for: request)
        guard (response as? HTTPURLResponse)?.statusCode == 200, let (release, asset) = try select(JSONDecoder().decode([StudioRelease].self, from: data)) else { throw StudioError.message("No compatible LIVE studio release is available yet. Try again later.") }
        let version = String(release.tag_name.dropFirst(prefix.count))
        try FileManager.default.createDirectory(at: StudioUpdateClient.cache, withIntermediateDirectories: true)
        let space = try StudioUpdateClient.cache.resourceValues(forKeys: [.volumeAvailableCapacityForImportantUsageKey]).volumeAvailableCapacityForImportantUsage ?? 0
        guard space >= 2_500_000_000 else { throw StudioError.message("Free at least 2.5 GB before installing ZenWave Studio.") }
        let stage = StudioUpdateClient.cache.appendingPathComponent("desktop-\(UUID())", isDirectory: true)
        try FileManager.default.createDirectory(at: stage, withIntermediateDirectories: true)
        defer { try? FileManager.default.removeItem(at: stage) }
        var downloadRequest = URLRequest(url: asset.browser_download_url); downloadRequest.timeoutInterval = 300
        let (download, downloadResponse) = try await URLSession.shared.download(for: downloadRequest)
        guard (downloadResponse as? HTTPURLResponse)?.statusCode == 200 else { throw StudioError.message("Could not download ZenWave Studio.") }
        let archive = stage.appendingPathComponent("studio.zip")
        try FileManager.default.moveItem(at: download, to: archive)
        try await Task.detached {
            guard Int64(try archive.resourceValues(forKeys: [.fileSizeKey]).fileSize ?? 0) == asset.size,
                  try ContentHistory.fileHash(archive) == String(asset.digest!.dropFirst(7)).lowercased() else { throw StudioError.message("The LIVE studio download checksum did not match GitHub.") }
            let listing = try StudioUpdateClient.run("/usr/bin/zipinfo", ["-1", archive.path])
            try validateEntries(listing.split(separator: "\n").map(String.init))
            let details = try StudioUpdateClient.run("/usr/bin/zipinfo", ["-l", archive.path])
            for line in details.split(separator: "\n") where line.hasPrefix("l") {
                guard let range = line.range(of: "ZenWave Studio.app/") else { throw StudioError.message("Invalid LIVE studio link.") }
                let name = String(line[range.lowerBound...])
                let link = try StudioUpdateClient.run("/usr/bin/unzip", ["-p", archive.path, name])
                let resolved = (("/" + name as NSString).deletingLastPathComponent + "/" + link as NSString).standardizingPath
                guard !link.hasPrefix("/"), resolved.hasPrefix("/ZenWave Studio.app/") else { throw StudioError.message("The LIVE studio archive contains an unsafe link.") }
            }
            let totals = try StudioUpdateClient.run("/usr/bin/zipinfo", ["-t", archive.path])
            let pattern = try NSRegularExpression(pattern: "([0-9]+) bytes uncompressed")
            guard let match = pattern.firstMatch(in: totals, range: NSRange(totals.startIndex..., in: totals)), let range = Range(match.range(at: 1), in: totals), let expanded = Int64(totals[range]), expanded <= 2_000_000_000 else { throw StudioError.message("The LIVE studio archive is too large.") }
            let unpacked = stage.appendingPathComponent("Unpacked", isDirectory: true)
            try FileManager.default.createDirectory(at: unpacked, withIntermediateDirectories: true)
            _ = try StudioUpdateClient.run("/usr/bin/ditto", ["-x", "-k", archive.path, unpacked.path])
            let app = unpacked.appendingPathComponent("ZenWave Studio.app")
            guard let info = NSDictionary(contentsOf: app.appendingPathComponent("Contents/Info.plist")), info["CFBundleIdentifier"] as? String == "com.zenwave.contentstudio.desktop", info["CFBundleShortVersionString"] as? String == version, info["CFBundleExecutable"] as? String == "ZenWave Studio" else { throw StudioError.message("The downloaded LIVE studio identity is incorrect.") }
            let canonical = app.resolvingSymlinksInPath().path + "/"
            let files = FileManager.default.enumerator(at: app, includingPropertiesForKeys: [.isSymbolicLinkKey])!
            while let file = files.nextObject() as? URL {
                if (try file.resourceValues(forKeys: [.isSymbolicLinkKey]).isSymbolicLink) == true && !file.resolvingSymlinksInPath().path.hasPrefix(canonical) { throw StudioError.message("The LIVE studio archive contains an unsafe link.") }
            }
            _ = try StudioUpdateClient.run("/usr/bin/codesign", ["--verify", "--deep", "--strict", app.path])
            try FileManager.default.createDirectory(at: target.deletingLastPathComponent(), withIntermediateDirectories: true)
            let incoming = target.deletingLastPathComponent().appendingPathComponent(".ZenWave-Studio-\(UUID()).app")
            defer { try? FileManager.default.removeItem(at: incoming) }
            _ = try StudioUpdateClient.run("/usr/bin/ditto", [app.path, incoming.path])
            _ = try StudioUpdateClient.run("/usr/bin/codesign", ["--verify", "--deep", "--strict", incoming.path])
            if FileManager.default.fileExists(atPath: target.path) {
                guard NSRunningApplication.runningApplications(withBundleIdentifier: "com.zenwave.contentstudio.desktop").isEmpty else { throw StudioError.message("Close ZenWave Studio before completing this upgrade.") }
                let previous = target.deletingLastPathComponent().appendingPathComponent("ZenWave Studio Previous-\(UUID()).app")
                try FileManager.default.moveItem(at: target, to: previous)
                do { try FileManager.default.moveItem(at: incoming, to: target) }
                catch { try? FileManager.default.moveItem(at: previous, to: target); throw error }
            } else { try FileManager.default.moveItem(at: incoming, to: target) }
        }.value
        return target
    }
}
