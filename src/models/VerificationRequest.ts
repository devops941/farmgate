import mongoose, { Document, Schema, Types } from 'mongoose';

export interface ISubmittedDocument {
  docType: 'id_proof' | 'land_record' | 'farm_photo' | 'certificate' | 'other';
  docUrl: string;
  uploadedAt: Date;
}

export interface IStatusHistory {
  status: 'pending' | 'under_review' | 'approved' | 'rejected' | 'info_requested';
  changedBy: Types.ObjectId;
  changedByRole: string;
  note: string;
  changedAt: Date;
}

export interface IVerificationRequest extends Document {
  farmerId: Types.ObjectId;
  farmId?: Types.ObjectId;
  status?: 'pending' | 'under_review' | 'approved' | 'rejected' | 'info_requested';
  submittedDocuments?: ISubmittedDocument[];
  farmerNotes?: string;
  adminNotes?: string;
  reviewedBy?: Types.ObjectId;
  reviewedAt?: Date;
  rejectionReason?: string;
  requestedInfoDetails?: string;
  statusHistory?: IStatusHistory[];
  createdAt?: Date;
  updatedAt?: Date;
}

const SubmittedDocumentSchema = new Schema<ISubmittedDocument>(
  {
    docType: {
      type: String,
      enum: {
        values: ['id_proof', 'land_record', 'farm_photo', 'certificate', 'other'],
        message: '{VALUE} is not a valid document type',
      },
      required: [true, 'Document type is required'],
    },
    docUrl: {
      type: String,
      required: [true, 'Document URL is required'],
    },
    uploadedAt: {
      type: Date,
      default: () => new Date(),
      required: [true, 'Upload date is required'],
    },
  },
  { _id: true }
);

const StatusHistorySchema = new Schema<IStatusHistory>(
  {
    status: {
      type: String,
      enum: {
        values: ['pending', 'under_review', 'approved', 'rejected', 'info_requested'],
        message: '{VALUE} is not a valid status',
      },
      required: [true, 'Status is required'],
    },
    changedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Changed by user ID is required'],
    },
    changedByRole: {
      type: String,
      required: [true, 'Changed by role is required'],
    },
    note: {
      type: String,
      default: '',
    },
    changedAt: {
      type: Date,
      default: () => new Date(),
      required: [true, 'Change date is required'],
    },
  },
  { _id: true }
);

const VerificationRequestSchema = new Schema<IVerificationRequest>(
  {
    farmerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Farmer ID is required'],
      index: true,
    },
    farmId: {
      type: Schema.Types.ObjectId,
      ref: 'Farm',
    },
    status: {
      type: String,
      enum: {
        values: ['pending', 'under_review', 'approved', 'rejected', 'info_requested'],
        message: '{VALUE} is not a valid verification status',
      },
      default: 'pending',
      index: true,
    },
    submittedDocuments: {
      type: [SubmittedDocumentSchema],
      default: [],
    },
    farmerNotes: {
      type: String,
      maxlength: [500, 'Farmer notes cannot exceed 500 characters'],
      default: '',
    },
    adminNotes: {
      type: String,
      maxlength: [500, 'Admin notes cannot exceed 500 characters'],
      default: '',
      select: false,
    },
    reviewedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      select: false,
    },
    reviewedAt: {
      type: Date,
      select: false,
    },
    rejectionReason: {
      type: String,
      default: '',
      select: false,
    },
    requestedInfoDetails: {
      type: String,
      default: '',
      select: false,
    },
    statusHistory: {
      type: [StatusHistorySchema],
      default: [],
      select: false,
    },
  },
  {
    timestamps: true,
  }
);

// Create indexes
VerificationRequestSchema.index({ farmerId: 1 });
VerificationRequestSchema.index({ status: 1 });
VerificationRequestSchema.index({ farmerId: 1, status: 1 });

// Export model
export const VerificationRequest =
  mongoose.models.VerificationRequest ||
  mongoose.model<IVerificationRequest>('VerificationRequest', VerificationRequestSchema);
