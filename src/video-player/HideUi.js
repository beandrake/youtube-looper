import EventSystem from './../common/EventSystem.js';
import Listener from './../common/Listener.js';
/**
 * HideUi
 * A button that toggles whether the player is visually hidden.
 */
class HideUi {
	// @param buttonId - id for a button element.
	// @param hiderId - id of the element to hide.
	constructor(buttonId, hiderId) {
		this.hider = document.getElementById(hiderId);
		this.defaultDisplayValue = this.hider.style.display;
				
		const buttonFunction = () => this.togglePlayerHidden();
		this.button = new Listener(buttonId, buttonFunction);
	}

	// Toggle whether the video player is hidden.
	togglePlayerHidden() {
		if (this.hider.style.display == "none") {
			this.hider.style.display = this.defaultDisplayValue;
		} else {
			this.hider.style.display = "none";
		}
	}
}

/*
	ISSUE:
		Repro:
			1. Open the web app in Chrome or Edge.
			2. Hide the player.
			3. Start playing a different video.
			4. Unhide the player.
		
		Result:
			The now-visible player will not show any visuals from the video,
			though it will keep playing the audio and the YouTube UI will
			display as normal, including Close Captions.
		
		There are a few interesting quirks to this behavior:
		  -	It occurs consistently in Chrome/Edge but never in Firefox.
		  -	If the player is resized (because the user either explicitly
			resized the player or it automatically resized due to the window
			resizing) then the video will reappear.
		  -	If a new video is loaded (including the current	video restarting)
			then the video will reappear.
				Note that pausing/unpausing the video has no visual effect.
		
		This makes me think that this behavior is caused by an attempt to
		optimize by certain browsers. Presumably when the video starts playing
		it does a check to see if it's certain kinds of visible, and if that
		check fails then the browser opts to save bandwidth by not displaying
		the video. Not certain, but that's my current theory.

		As for what to do about it...that's something I'll have to think on.
		I like having the ability to hide the player for an audio-only
		experience, so I would rather have the feature with this odd bug
		than not have it.  But it would feel more polished to fix it. Though
		any fix for this kind of issue will likely be a bit of a hack...
		
		  -	There might be some way to force a "refresh" by adding and then
			removing an element that occupies space from the div, which in turn
			would trigger a resize of the div and thus the player?
				However, that wouldn't work if the user had already adjusted
				the size of the player, since that prevents it from any further
				automatic dynamic resizing.
*/

export default HideUi;