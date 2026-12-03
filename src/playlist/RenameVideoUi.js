import EventSystem from './../common/EventSystem.js';
import Listener from './../common/Listener.js';
import TextOps from './../utils/TextOps.js';
/**
 * RenameVideoUi
 * The interface that renames videos in the playlist.
 * 
 * Here's the intended flow of renaming:
 * 	1. User clicks the Rename button.
 * 	2. This unhides the popUpDiv, which contains:
 * 		- A mask which obscures everything else (such as a dark tint).
 * 		- An in-window pop-up box.
 * 	3. The pop-up contains a text field, a confirm button, and a cancel button.
 * 	4. The text field is auto-populated with playlist selection's name.
 *  5. Canceling aborts the operation and hides the mask and pop-up.
 *  6. Confirming changes the name in the playlist and hides mask and pop-up.
 * 
 * See initializePopUpElements() for details about the expected structure of
 * popUpDiv's HTML.
 */
class RenameVideoUi {
	// @param buttonId - id of a button element that starts the rename process
	// @param popUpId - id of a div containing all elements needed to rename
	// @param playlistUi - PlaylistUi to retrieve selection from
	constructor(buttonId, popUpId, playlistUi) {		
		this.playlistUi = playlistUi;

		this._initializePopUpElements(popUpId);

		const buttonFunction = () => this.startRenameProcess();
		this.startRenameButton = new Listener(buttonId, buttonFunction);
	}

	
	// Start tracking pop-up elements and hide them if not already hidden.
	_initializePopUpElements(popUpId) {
		// get the div that contains all of the pop-up related stuff
		this.popUpDiv = document.getElementById(popUpId);

		// There should be only one input, the field to type the new name in.
		this.textInput = this.popUpDiv.getElementsByTagName('input')[0];

		// There should be two buttons, Confirm and Cancel, in that order.
		const buttonList = this.popUpDiv.getElementsByTagName('button');
		this.confirmButton = buttonList[0];
		this.cancelButton = buttonList[1];

		// Listeners for both buttons
		const confirmCallback = (event) => this._finalizeRenameProcess(event);
		this.confirmListener = new Listener(this.confirmButton, confirmCallback);

		const cancelCallback = (event) => this._cancelRenameProcess(event);
		this.cancelListener = new Listener(this.cancelButton, cancelCallback);

		// Listener so ESC key can cancel pop-up
		const keyCallback = (e) => this._hotkeyCheck(e);
		this.keyListener = new Listener(document, keyCallback, ['keydown']);

		this._hidePopUps();
	}

	// Hide pop-up elements and remove focus from them.
	_hidePopUps() {
		this.textInput.blur();
		this.confirmButton.blur();
		this.cancelButton.blur();

		this.popUpDiv.style.display = "none";
	}

	// Unhide pop-up elements and set focus to text field.
	_unhidePopUps() {
		this.popUpDiv.style.display = "inline";
		this.textInput.focus();
	}

	// Start the rename process by recording selection and revealing pop-up.
	startRenameProcess() {
		// Snapshot id of current track.
		this.renamingId = this.playlistUi.getSelectedVideoId();
		
		// Populate text field with the old name.
		let previousName = this.playlistUi.getSelectedVideoName();
		this.textInput.value = previousName;

		this._unhidePopUps();
	}

	// Abort rename process.
	_cancelRenameProcess(event) {
		// prevent default form behavior of reloading the page
		event.preventDefault();

		this._hidePopUps();
	}


	// The user has complete the rename process, apply changes to video list.
	_finalizeRenameProcess(event) {
		// No matter what, if you click the submit button, this will
		// trigger. But if your inputs and button are in the same form
		// element, then pressing enter while an input is selected will
		// also cause this to trigger.
		
		// prevent default form behavior of reloading the page
		event.preventDefault();

		// Retrieve user's updated name from text field.
		const newName = TextOps.trimOuterWhiteSpace( this.textInput.value );

		// Tell playlist to update to the new name.
		try {
			var eventType = "user.command.playlist.rename";
			const details = {
				id: this.renamingId,
				title: newName
			};
			EventSystem.publish(eventType, details);
		} catch (error) {
			let message = `Failed to rename video, something went wrong.`;
			EventSystem.publishError(message);
			return;
		}

		this._hidePopUps();
	}

	// Use ESC to cancel pop-up
	_hotkeyCheck(event) {
		// If this somehow gets triggered when pop-up is inactive, do nothing.
		if (this.popUpDiv.style.display == "none") {
			return;
		}
		
		if (event.key == "Escape") {
			this._cancelRenameProcess(event);
		}
	}
}

export default RenameVideoUi;