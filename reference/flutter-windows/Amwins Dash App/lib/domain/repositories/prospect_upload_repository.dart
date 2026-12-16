import '../../core/errors/failures.dart';
import '../../data/repositories/prospect_upload_repository_impl.dart';

abstract class ProspectUploadRepository {
  Future<Either<Failure, ProspectFileData>> pickAndParseProspects();
}
