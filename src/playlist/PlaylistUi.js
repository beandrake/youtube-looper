import EventSystem from './../common/EventSystem.js';
import './../../lib/purify.min.js'; // DOMPurify
import Listener from './../common/Listener.js';
import TextOps from './../utils/TextOps.js';
import YouTubeOps from './../utils/YouTubeOps.js';

/**
 * PlaylistUi
 * Manages the Playlist UI.
 */
class PlaylistUi {
	// @param playlistId - id of element which will contain playlist entries
	constructor(playlistId) {
		this.playlistElement = document.getElementById(playlistId);

		this.groupName = "video-option";

		this._setupEventListening();
	}

	// For both DOM events and custom events.
	_setupEventListening() {
		// When any radio button is clicked, loadVideo gets called
		let callback = (event) => this.loadVideo(event.target.value);
		this.radioListener = new Listener(this.playlistElement, callback, 'change');

		// Whenever PlaylistData is updated, we want to update our UI to match.
		callback = (event) => this.updateWebpage(event);
		EventSystem.subscribe("playlist.updated", callback);
	}

	// Replaces the YouTube video in the iframe with the user's selection
	loadVideo(youtubeId) {
		// create new looping embedded URL for iframe and apply it to the iframe
		const generatedUrl = YouTubeOps.generateLoopingUrl(youtubeId);
		
		// Sanitize HTML to prevent HTML/script injection.
		var cleanedUrl = DOMPurify.sanitize(
			generatedUrl,   // Empty lists to disallow everything
			{ ALLOWED_TAGS: [],	ALLOWED_ATTR: [], }
		);

		//this.videoFrame.src = cleanedUrl;
		//this.youtubeUi.loadAndPlayVideo(youtubeId);
		EventSystem.publish(
			"user.command.player.launch",
			{ youtubeId: youtubeId }
		);
	}

	// Returns index of video that is currently selected, or null if none
	getSelectedVideoIndex() {
		// get element radio button that is currently checked
		const element = document.querySelector(`input[name=${this.groupName}]:checked`);
		if (element == null) {
			return null;
		}

		const [index, id] = this._extractDataFromElementId(element.id);
		return index;
	}

	// Returns id of video that is currently selected, or null if none
	getSelectedVideoId() {
		// get element radio button that is currently checked
		const element = document.querySelector(`input[name=${this.groupName}]:checked`);
		if (element == null) {
			return null;
		}
		
		const [index, id] = this._extractDataFromElementId(element.id);
		return id;
	}

	// Returns name of video that is currently selected, or null if none
	getSelectedVideoName() {
		// get element radio button that is currently checked
		const element = document.querySelector(`input[name=${this.groupName}]:checked`);
		if (element == null) {
			return null;
		}

		// A label element immediately follows each radio button
		// The label's text is the name		
		return element.nextElementSibling.textContent;
	}

	// We store information relevant to the video in the element's id,
	// using hyphens (-) as delimiters.  Example: playlist-3-101
	//	The first numerical value is the video's index.
	//	The second numerical value is the video's id from PlaylistData.
	_generateElementId(index, id) {
		return `playlist-${index}-${id}`;
	}

	_extractDataFromElementId(elementId) {
		const [, index, id] = elementId.split("-");
		return [Number(index), Number(id)];
	}


	// Updates playlistElement's innerHTML to represent PlaylistData
	// @param event - contains PlaylistData
	updateWebpage(event) {
		// record selection so we can select it again, if it still exists
		const selectionId = this.getSelectedVideoId();
		
		const videoList = event.details.videoList;
		
		// Generates HTML that we will insert within the playlist HTML element
		let html = '';
		let index = 0
		for (let video of videoList) {
			const checked = (video.id == selectionId) ? `checked="X"` : '';
			let elementId = this._generateElementId(index, video.id);
			html += `
				<input
					type="radio" name="${this.groupName}"
					id="${elementId}" value="${video.youtubeId}"
					${checked}
				>
				<label for="${elementId}">${video.title}</label><br>`;
			index++;
		}

		// Sanitize HTML to prevent HTML/script injection.
		var cleanHtml = DOMPurify.sanitize(
			html,
			{	// Anything not in this list will be stripped away.
				ALLOWED_TAGS: ['input', 'label', 'br'],
				ALLOWED_ATTR: ['type', 'name', 'id', 'value', 'checked', 'for'],
			}
		);
		
		// apply what we created to the page
		this.playlistElement.innerHTML = cleanHtml;

		// if radio buttons exist and one isn't selected, select the first one
		if (this.getSelectedVideoId() == null && index > 0) {
			const firstId = this._generateElementId(0, videoList[0].id);
			const firstRadioButton = document.getElementById(firstId);
			firstRadioButton.checked = true;
			// load the newly selected video into the player
			this.loadVideo(firstRadioButton.value);
		}
	}
}

export default PlaylistUi;