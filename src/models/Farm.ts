import mongoose, { Document, Schema, Types } from 'mongoose';

export interface ICertification {
  name: string;
  issuedBy: string;
  validUntil: Date;
  documentUrl: string;
}

export interface IFarm extends Document {
  farmerId: Types.ObjectId;
  farmName: string;
  description?: string;
  district: string;
  state?: string;
  postalCode?: string;
  fullAddress?: string;
  farmSize?: number;
  farmSizeUnit?: 'acres' | 'hectares' | 'guntas' | 'cents';
  cropCategories?: Types.ObjectId[];
  farmingMethods?: ('organic' | 'conventional' | 'integrated' | 'natural' | 'biodynamic')[];
  photos?: string[];
  certifications?: ICertification[];
  isPrimary?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

const CertificationSchema = new Schema<ICertification>(
  {
    name: {
      type: String,
      required: [true, 'Certification name is required'],
    },
    issuedBy: {
      type: String,
      required: [true, 'Issuing authority is required'],
    },
    validUntil: {
      type: Date,
      required: [true, 'Valid until date is required'],
    },
    documentUrl: {
      type: String,
      default: '',
    },
  },
  { _id: true }
);

const FarmSchema = new Schema<IFarm>(
  {
    farmerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Farmer ID is required'],
      index: true,
    },
    farmName: {
      type: String,
      required: [true, 'Farm name is required'],
      maxlength: [150, 'Farm name cannot exceed 150 characters'],
      trim: true,
    },
    description: {
      type: String,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
      default: '',
    },
    district: {
      type: String,
      required: [true, 'District is required'],
      trim: true,
    },
    state: {
      type: String,
      default: 'Tamil Nadu',
      trim: true,
    },
    postalCode: {
      type: String,
      match: [/^\d{6}$/, 'Please provide a valid postal code'],
    },
    fullAddress: {
      type: String,
      default: '',
    },
    farmSize: {
      type: Number,
      min: [0, 'Farm size cannot be negative'],
      default: 0,
    },
    farmSizeUnit: {
      type: String,
      enum: {
        values: ['acres', 'hectares', 'guntas', 'cents'],
        message: '{VALUE} is not a valid farm size unit',
      },
      default: 'acres',
    },
    cropCategories: {
      type: [Schema.Types.ObjectId],
      ref: 'Category',
      default: [],
    },
    farmingMethods: {
      type: [String],
      enum: {
        values: ['organic', 'conventional', 'integrated', 'natural', 'biodynamic'],
        message: '{VALUE} is not a valid farming method',
      },
      default: [],
    },
    photos: {
      type: [String],
      validate: [
        function (photos: string[]) {
          return photos.length <= 10;
        },
        'Cannot have more than 10 photos',
      ],
      default: [],
    },
    certifications: {
      type: [CertificationSchema],
      default: [],
    },
    isPrimary: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Create indexes
FarmSchema.index({ farmerId: 1 });

// Export model
export const Farm =
  mongoose.models.Farm ||
  mongoose.model<IFarm>('Farm', FarmSchema);
