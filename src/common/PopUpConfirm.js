import EventSystem from './../common/EventSystem.js';
import Listener from './../common/Listener.js';
import './../../lib/purify.min.js'; // DOMPurify
/**
 * PopUpConfirm
 * A generic pop-up that asks the user to confirm or cancel.
 * 
 * Here's the intended flow:
 * 	1. User tries to do an action, which results in calling start().
 *  2. Pop-up unhides, asking the user to confirm or cancel.
 *  3. Canceling aborts the operation and hides the pop-up.
 *  4. Confirming invokes a callback that perform the action and then hides the
 *     pop-up.
 * 
 *  The pop-up needs to contain:
 *    - A confirm button and a cancel button, in that order.
 *    - A p element, which can optionally be prepared with a default message.
 * 	It is recommended that the pop-up also contain:
 *    - A mask which obscures and disables interaction with other unrelated
 *      elements, ensuring that while the pop-up is present we are only doing
 *      pop-up things.
 */
class PopUpConfirm {
	// @param popUpId - id of a div containing all pop-up elements
	constructor(popUpId) {
		this.awaitingConfirmation = false;
		this._initializeElements(popUpId);
		this._initializeListeners();
		this._hidePopUps();

		EventSystem.subscribe(
			"user.command.request.user.confirmation",
			(event) => this.start(
				event.details.callback,
				event.details.message
			)
		);
	}

	// Launch a pop-up asking the user to confirm or cancel.
	// @param callback - function to call if the user confirms
	// @param message (optional) - a message to display
	// @return - true means the pop-up was successfully launched,
	//           false means it was already in use and nothing happened
	start(callback, message=null) {
		if (this.awaitingConfirmation) {
			return false;
		}
		this.awaitingConfirmation = true;
		
		// when the pop-up is over, we will return focus to previous focus
		this.previousActiveElement = document.activeElement;

		this.callback = callback;		
		
		message = message != null ? message : this.messageDefault;
		var cleanMessage = DOMPurify.sanitize(
			message,
			{	// Anything not in this list will be stripped away.
				ALLOWED_TAGS: [
					'br', 'b', 'i', 'strong', 'em', 'mark', 'del', 'small',
					'sub', 'sup', 'ins', 'u'
				],
				ALLOWED_ATTR: [],
			}
		);
		this.message.innerHTML = cleanMessage;

		this._unhidePopUps();
		return true;
	}

	// Can't use pop-up if already in use; this lets you ask for permission.
	isAwaitingConfirmation() {
		return this.awaitingConfirmation == true;
	}

	// Whether the pop-up is currently preventing its own display.
	isHidden() {
		return this.popUpDiv.style.display == "none";
	}

	_initializeElements(popUpId) {
		// Get the div that contains all of the pop-up related stuff
		this.popUpDiv = document.getElementById(popUpId);
		// There will be a single p element to use as a message.
		this.message = this.popUpDiv.getElementsByTagName('p')[0];
		this.messageDefault = this.message.innerHTML;
		// There should be two buttons, Confirm and Cancel, in that order.
		const buttonList = this.popUpDiv.getElementsByTagName('button');
		this.confirmButton = buttonList[0];
		this.cancelButton = buttonList[1];
	}

	_initializeListeners() {
		const confirmCallback = (event) => this._confirmSelected(event);
		this.confirmListener = new Listener(this.confirmButton, confirmCallback);

		const cancelCallback = (event) => this._cancelSelected(event);
		this.cancelListener = new Listener(this.cancelButton, cancelCallback);

		// Let the user use arrow keys to switch button focus
		const callback = (e) => this._hotkeyCheck(e);
		this.keyListener = new Listener(document, callback, ['keydown']);
	}

	

	// Hide pop-up elements and remove focus from them.
	_hidePopUps() {
		this.confirmButton.blur();
		this.cancelButton.blur();

		this.popUpDiv.style.display = "none";
		
		if (this.previousActiveElement != null) {
			this.previousActiveElement.focus();
		}
	}

	// Unhide pop-up elements and set focus to text cancel button.
	_unhidePopUps() {
		this.popUpDiv.style.display = "inline";
		this.cancelButton.focus();
	}

	// Abort operation, get rid of pop-ups.
	_cancelSelected(event) {
		// prevent default form behavior of reloading the page
		event.preventDefault();

		// If this somehow gets triggered when pop-up is inactive, do nothing.
		if (!this.awaitingConfirmation) {
			return;
		}

		this._hidePopUps();
		this.awaitingConfirmation = false;
	}


	// User has selected confirm, so invoke the requested callback.
	_confirmSelected(event) {		
		// prevent default form behavior of reloading the page
		event.preventDefault();

		// If this somehow gets triggered when pop-up is inactive, do nothing.
		if (!this.awaitingConfirmation) {
			return;
		}

		// invoke the user's specified callback
		this.callback();

		this._hidePopUps();
		this.awaitingConfirmation = false;
	}


	// Use arrow keys to change which button is selected, or ESC to cancel.
	_hotkeyCheck(event) {
		// If this somehow gets triggered when pop-up is inactive, do nothing.
		if (!this.awaitingConfirmation) {
			return;
		}

		if (event.key == "Escape") {
			this._cancelSelected(event);
		} else if ( ["ArrowUp", "ArrowLeft"].includes(event.key) ) {
			this.confirmButton.focus();
		} else if ( ["ArrowDown", "ArrowRight"].includes(event.key) ) {
			this.cancelButton.focus();
		}
	}
}

export default PopUpConfirm;