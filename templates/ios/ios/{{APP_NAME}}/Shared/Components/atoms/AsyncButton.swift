import SwiftUI

/// A button whose next step waits on the server (a save, a sign-in, a
/// connection, a payment): from the tap until the call settles it refuses a
/// second tap and, past 300 ms, shows the shared working state
/// (`actionWorking`): its label turns into `WorkingRing`. Never greyed, never
/// `.disabled`, never the system spinner.
///
/// A button that needs no answer (adding to a list, a favourite, a mark) is a
/// plain `Button`: it draws its done state on the tap, sends the request
/// behind, and puts the old state back if the server refuses.
struct AsyncButton<Label: View>: View {
    var role: ButtonRole? = nil
    let action: () async -> Void
    @ViewBuilder let label: () -> Label

    @State private var isInProgress = false

    init(
        role: ButtonRole? = nil,
        action: @escaping () async -> Void,
        @ViewBuilder label: @escaping () -> Label
    ) {
        self.role = role
        self.action = action
        self.label = label
    }

    var body: some View {
        Button(role: role) {
            guard !isInProgress else { return }
            isInProgress = true
            Task {
                await action()
                withAnimation(.snappy) { isInProgress = false }
            }
        } label: {
            WorkingLabel(label: label)
        }
        .actionWorking(isInProgress)
    }
}

extension AsyncButton where Label == Text {
    init(_ title: LocalizedStringKey, role: ButtonRole? = nil, action: @escaping () async -> Void) {
        self.init(role: role, action: action) { Text(title) }
    }
}

extension AsyncButton where Label == SwiftUI.Label<Text, Image> {
    init(
        _ title: LocalizedStringKey,
        systemImage: String,
        role: ButtonRole? = nil,
        action: @escaping () async -> Void
    ) {
        self.init(role: role, action: action) { SwiftUI.Label(title, systemImage: systemImage) }
    }
}

#Preview {
    VStack(spacing: 16) {
        AsyncButton("Réessayer") { try? await Task.sleep(for: .seconds(2)) }
        AsyncButton("Synchroniser", systemImage: "arrow.triangle.2.circlepath") {
            try? await Task.sleep(for: .seconds(2))
        }
        .buttonStyle(.borderedProminent)
    }
    .padding()
}
