import Foundation
import Testing
@testable import {{APP_NAME}}

/// One at a time: they share the folder a sign-out empties.
@Suite(.serialized)
struct SnapshotCacheTests {
    private let cache = SnapshotCache<[String]>("snapshot-cache-tests", version: 1)

    @Test func aScreenReopensOnWhatItShowed() {
        cache.write(["first"], askedIn: SnapshotCaches.session)

        #expect(cache.read() == ["first"])
        SnapshotCaches.clear()
        #expect(cache.read() == nil)
    }

    @Test func anAnswerAfterTheSignOutIsDropped() {
        let asked = SnapshotCaches.session
        SnapshotCaches.clear()

        cache.write(["of the account that left"], askedIn: asked)

        #expect(cache.read() == nil)
    }

    @Test func theNextAccountKeepsItsOwn() {
        let asked = SnapshotCaches.session
        SnapshotCaches.clear()
        cache.write(["of the next account"], askedIn: SnapshotCaches.session)

        cache.write(["of the account that left"], askedIn: asked)

        #expect(cache.read() == ["of the next account"])
        SnapshotCaches.clear()
    }
}
