import SwiftUI

struct DeleteAccountButton: View {
    var isDeleting: Bool
    let action: () -> Void

    var body: some View {
        // Deleting waits on the server: the shared working state, a ring
        // trailing the row past 300 ms, the row never greyed.
        Button(role: .destructive, action: action) {
            HStack {
                Label {
                    Text("Supprimer mon compte")
                } icon: {
                    Image(systemName: "trash")
                        .foregroundStyle(.red)
                }
                Spacer()
                WorkingAccessory()
            }
            .contentShape(.rect)
        }
        .actionWorking(isDeleting)
        .accessibilityIdentifier("delete-account")
    }
}

#Preview {
    List {
        DeleteAccountButton(isDeleting: false) {}
        DeleteAccountButton(isDeleting: true) {}
    }
}
