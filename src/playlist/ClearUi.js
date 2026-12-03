import EventSystem from './../common/EventSystem.js';
import Listener from './../common/Listener.js';
/**
 * ClearUi
 * Clears all songs from the playlist.
 */
class ClearUi {
	// @param buttonId - id for a button element.
	constructor(buttonId) {
		const buttonFunction = () => this.clearPlaylist();
		this.button = new Listener(buttonId, buttonFunction);
	}

	// Sends the command to clear the playlist of entries
	clearPlaylist() {
		// Instead of immediately clearing the playlist with a single click,
		// we'll tell the pop-up confirmation box to request the user's
		// confirmation. If the user confirms, it will run our callback,
		// which will clear the playlist.
		const callback = () => {
			EventSystem.publish("user.command.playlist.clear");
		}
		const message = `Delete everything in the video list?`
		const details = { callback: callback, message: message };
		EventSystem.publish("user.command.request.user.confirmation", details);
	}
}

export default ClearUi;
