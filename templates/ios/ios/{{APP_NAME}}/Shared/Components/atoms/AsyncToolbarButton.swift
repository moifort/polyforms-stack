import SwiftUI

/// A bar button whose action is async. With `showsRing` (the default) it is
/// for a step that waits on the server (a save, a sign-in): past 300 ms its
/// icon turns into `WorkingRing`, the bar's round keeping its size. With
/// `showsRing: false` it is for an action that needs no answer (a favourite):
/// the caller draws the effect at once and the call goes out behind, so the
/// icon never turns into the ring. Never greyed, never `.disabled`.
struct AsyncToolbarButton: View {
    let title: LocalizedStringKey
    let systemImage: String
    var role: ButtonRole? = nil
    var showsRing = true
    let action: () async -> Void

    @State private var isInProgress = false
    /// The ring is on screen, after `settleWorking`'s delay. Held here, not
    /// read from `actionWorking`'s environment: the bar redraws its button
    /// from the button's own state only.
    @State private var ringIsShown = false
    @State private var ringShownAt: ContinuousClock.Instant?

    var body: some View {
        Button(role: role) {
            guard !isInProgress else { return }
            isInProgress = true
            Task {
                await action()
                isInProgress = false
            }
        } label: {
            if ringIsShown {
                WorkingRing()
            } else {
                Label(title, systemImage: systemImage)
            }
        }
        .labelStyle(.iconOnly)
        .allowsHitTesting(!isInProgress)
        .task(id: isInProgress) {
            guard showsRing else { return }
            await settleWorking(isInProgress, isShown: $ringIsShown, shownAt: $ringShownAt)
        }
    }
}

#Preview("Idle") {
    NavigationStack {
        Text("Contenu")
            .toolbar {
                ToolbarItem(placement: .confirmationAction) {
                    AsyncToolbarButton(title: "Enregistrer", systemImage: "checkmark") {}
                }
            }
    }
}

#Preview("In progress") {
    NavigationStack {
        Text("Contenu")
            .toolbar {
                ToolbarItem(placement: .confirmationAction) {
                    // A long action keeps the ring on screen in the canvas.
                    AsyncToolbarButton(title: "Enregistrer", systemImage: "checkmark") {
                        try? await Task.sleep(for: .seconds(60))
                    }
                }
            }
    }
}

#Preview("Destructive") {
    NavigationStack {
        Text("Contenu")
            .toolbar {
                ToolbarItem(placement: .destructiveAction) {
                    AsyncToolbarButton(
                        title: "Supprimer",
                        systemImage: "trash",
                        role: .destructive
                    ) {}
                }
            }
    }
}
