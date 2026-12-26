import mongoose, {
  isValidObjectId,
  Model,
  ProjectionType,
  QueryOptions,
  Types,
  UpdateQuery,
} from "mongoose";

export default abstract class BaseRepository<TDocument> {
  constructor(protected model: Model<TDocument>) {}

  createDocument(data: Partial<TDocument>): Promise<TDocument> {
    return this.model.create(data);
  }

  findOneDocument(
    filters: any,
    projection?: ProjectionType<TDocument> | null,
    options?: QueryOptions<TDocument> | null
  ) {
    return this.model.findOne(filters, projection, options);
  }

  findDocumentById({
    id,
    projection = null,
  }: {
    id: mongoose.Schema.Types.ObjectId | Types.ObjectId | string;
    projection?: ProjectionType<TDocument> | null;
  }) {
    if (!isValidObjectId(id)) throw new Error("invalid ObjectId formate");
    return this.model.findById(id, projection);
  }

  updateDocumentById(
    _id: mongoose.Schema.Types.ObjectId | Types.ObjectId | string,
    data: UpdateQuery<TDocument>,
    options?: QueryOptions<TDocument> | null
  ) {
    if (!isValidObjectId(_id)) throw new Error("invalid ObjectId formate");
    return this.model.findByIdAndUpdate(_id, data, options);
  }

  updateOneDocument(
    filters: any,
    data: UpdateQuery<TDocument>,
    options?: QueryOptions<TDocument> | null
  ) {
    return this.model.findOneAndUpdate(filters, data, {
      new: true,
      ...options,
    });
  }

  findDocuments(
    filters: any = {},
    projection: ProjectionType<TDocument> | null = null,
    options?: QueryOptions<TDocument> & { populate?: any }
  ) {
    if (options?.populate) {
      return this.model.find(filters, projection, options).populate(options.populate);
    }
    return this.model.find(filters, projection, options);
  }
}