import { Schema, model, models } from "mongoose";

const jobApplicationSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    company: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },

    role: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },

    status: {
      type: String,
      enum: ["Applied", "Interview", "Offer", "Rejected"],
      default: "Applied",
    },

    applicationDate: {
      type: Date,
      default: Date.now,
    },

    jobType: {
    type: String,
    enum: ["Full-time", "Part-time", "Internship", "Contract", "Other"],
    default: "Other",
    },

    interviewDate: {
      type: Date,
      default: null,
    },

    followUpDate: {
      type: Date,
      default: null,
    },

    resumeFile: {
      storagePath: { type: String, default: "" },
      originalName: { type: String, default: "" },
      mimeType: { type: String, default: "" },
      sizeBytes: { type: Number, default: 0 },
      uploadedAt: { type: Date, default: null },
    },

    jobDescriptionFile: {
      storagePath: { type: String, default: "" },
      originalName: { type: String, default: "" },
      mimeType: { type: String, default: "" },
      sizeBytes: { type: Number, default: 0 },
      uploadedAt: { type: Date, default: null },
    },

    jobDescriptionText: {
      type: String,
      default: "",
    },

    resumeText: {
      type: String,
      default: "",
    },

    jobDescriptionExtractedText: {
      type: String,
      default: "",
    },
        resumeAnalysisCache: {
      cacheKey: {
        type: String,
        default: "",
      },
      result: {
        type: Schema.Types.Mixed,
        default: null,
      },
      generatedAt: {
        type: Date,
        default: null,
      },
    },
  },
  
  {
    timestamps: true,
  },
);

const JobApplication =
  models.JobApplication || model("JobApplication", jobApplicationSchema);

export default JobApplication;
