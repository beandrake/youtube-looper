import EventSystem from './../common/EventSystem.js';
import FileOps from './../utils/FileOps.js';
import YouTubeOps from './../utils/YouTubeOps.js';
/**
 * PlaylistData
 * Manages the data for playlist records (pairs of titles and YouTube IDs).
 */
class PlaylistData {
	constructor() {
		this.videoList = [];
		this.nextId = 100;

		this._initialize();
	}

	_initialize() {
		// subscribe to events that modify playlist
		EventSystem.subscribe(
			"user.command.playlist.add",
			(event) => this.appendVideo(
				event.details.title,
				event.details.youtubeId
			)
		);
		EventSystem.subscribe(
			"user.command.playlist.move.earlier",
			(event) => this.shiftVideoEarlier(
				event.details.id,
				event.details.circular
			)
		);
		EventSystem.subscribe(
			"user.command.playlist.move.later",
			(event) => this.shiftVideoLater(
				event.details.id,
				event.details.circular
			)
		);
		EventSystem.subscribe(
			"user.command.playlist.rename",
			(event) => this.updateTitle(
				event.details.id,
				event.details.title
			)
		);
		EventSystem.subscribe(
			"user.command.playlist.delete",
			(event) => this.removeVideo(event.details.id)
		);
		EventSystem.subscribe(
			"user.command.playlist.load",
			(event) => this.loadFromArray(event.details.videoList)
		);
		EventSystem.subscribe(
			"user.command.playlist.clear",
			() => this.clearAll()
		);
	}
	
	// When adding a new item to the list, this generates a distinct id.
	_assignNewId() {
		return this.nextId++;
	}

	// Empties playlist and considers data updated.
	clearAll() {
		this.videoList = [];
		this._considerMeUpdated();
	}

	// Add a video to the end of the list and consider data updated.
	appendVideo(title, youtubeId) {
		this._appendVideo(title, youtubeId);
		this._considerMeUpdated();
	}

	// Add a video to the end of the list.
	_appendVideo(title, youtubeId) {
		if (youtubeId.length != YouTubeOps.VIDEO_ID_LENGTH) {
			throw new TypeError("Invalid YouTube video ID.");
		}
		var video = {
			id: this._assignNewId(),
			title: title,
			youtubeId: youtubeId
		};
		this.videoList.push(video);
	}

	// Remove a video from the list and consider data updated.
	removeVideo(id) {
		this._removeVideo(id);
		this._considerMeUpdated();
	}

	// Remove a video from the list.
	_removeVideo(id) {
		let index = this._getIndexFromId(id);
		this._validateIndex(index);
		this.videoList.splice(index, 1);
	}

	// Find index associated with id
	_getIndexFromId(id) {
		for (let index=0; index < this.videoList.length; index++) {
			if (this.videoList[index].id == id) {
				return index;
			}
		}
		return -1;
	}

	// Update a video's title and consider data updated.
	updateTitle(id, title) {
		let index = this._getIndexFromId(id);
		this._validateIndex(index);
		this.videoList[index].title = title;
		this._considerMeUpdated();
	}

	// Shift video 1 index earlier and consider data updated.
	// @param id - id of video to move
	// @param underflow - if video is at the start of list, false will not move
	//                     the video, while true will move it to the end.
	shiftVideoEarlier(id, underflow=true) {
		let index = this._getIndexFromId(id);
		this._validateIndex(index);

		if (index > 0) {
			// swap video with the one before it
			let targetVideo = this.videoList[index];
			this.videoList[index] = this.videoList[index-1];
			this.videoList[index-1] = targetVideo;
		} else if (underflow) {
			// put at the end of the list
			let targetVideo = this.videoList[index];
			this._removeVideo(id);
			this.videoList.push(targetVideo);
		}
		this._considerMeUpdated();
	}

	// Shift video 1 index later and consider data updated.
	// @param id - id of video to move
	// @param overflow - if video is at the end of list, false will not move
	//                   the video, while true will move it to the start.
	shiftVideoLater(id, overflow=true) {
		let index = this._getIndexFromId(id);
		this._validateIndex(index);

		if (index < this.videoList.length-1) {
			// swap video with the one after it
			let targetVideo = this.videoList[index];
			this.videoList[index] = this.videoList[index+1];
			this.videoList[index+1] = targetVideo;
		} else if (overflow) {
			// put at the start of the list
			let targetVideo = this.videoList[index];
			this._removeVideo(id);
			this.videoList.unshift(targetVideo);
		}
		this._considerMeUpdated();
	}

	// throws an error if index is out of range
	_validateIndex(index) {
		if (index < 0 || index >= this.videoList.length) {
			throw new RangeError("Invalid index.");
		}
	}

	// Provides a deep copy of the video list.
	getVideoList() {
		let copyOfList = [];
		for (let video of this.videoList) {
			let newVideo = {
				id: video.id,
				title: video.title,
				youtubeId: video.youtubeId
			};
			copyOfList.push(newVideo);
		}
		return copyOfList;
	}

	// Triggers data update stuff
	_considerMeUpdated() {
		const details = { videoList: this.getVideoList() };
		EventSystem.publish("playlist.updated", details);
	}

	// Load a playlist from a pair data file; clears the previous playlist
	// @param source - file on the web containing playlist data
	async loadFromWebFile(source) {
		var stringData = await FileOps.loadFromWebFile(source);
		var dataList = JSON.parse(stringData);
		this.loadFromArray(dataList);

		return true;
	}

	// Load playlist from array; clears the previous playlist
	// @param list - an array of objects with youtubeId and title, at minimum
	loadFromArray(list) {
		var backupList = this.videoList;
		this.videoList = [];

		try {
			for (let video of list) {
				this._appendVideo( video.title, video.youtubeId );
			}
		} catch (error) {
			this.videoList = backupList;
			throw error;
		}
		this._considerMeUpdated();
	}
}

export default PlaylistData;