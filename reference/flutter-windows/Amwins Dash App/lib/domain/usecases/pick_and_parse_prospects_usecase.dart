import '../repositories/prospect_upload_repository.dart';
import '../../core/errors/failures.dart';
import '../../data/repositories/prospect_upload_repository_impl.dart';

class PickAndParseProspectsUseCase {
  final ProspectUploadRepository _repository;

  PickAndParseProspectsUseCase(this._repository);

  Future<Either<Failure, ProspectFileData>> call() async {
    return _repository.pickAndParseProspects();
  }
}
