import ApiError from "../../utils/ApiError.js";

class TimeInterval {
  constructor(startTime, endTime) {
    this.startTime = startTime;
    this.endTime = endTime;
    Object.freeze(this);
  }
  static create(startTimeInput, endTimeInput) {
    const startTime = new Date(startTimeInput);
    const endTime = new Date(endTimeInput);

    if (Number.isNaN(startTime.getTime()) || Number.isNaN(endTime.getTime())) {
      throw new ApiError(400, "startTime and endTime must be valid dates");
    }
    if (startTime >= endTime) {
      throw new ApiError(400, "startTime must be before endTime");
    }

    return new TimeInterval(startTime, endTime);
  }
  durationMinutes() {
    return (this.endTime.getTime() - this.startTime.getTime()) / 60000;
  }
  overlaps(other) {
    return this.startTime < other.endTime && other.startTime < this.endTime;
  }
}

export default TimeInterval;
