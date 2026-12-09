import 'package:dash/core/constants/app_colors.dart';
import 'package:dash/core/constants/app_assets.dart';
import 'package:dash/core/services/dependency_injection.dart';
import 'package:dash/core/themes/app_dimensions.dart';
import 'package:dash/presentation/routes/route_names.dart';
import 'package:dash/presentation/view_models/agent_search_view_model.dart';
import 'package:dash/presentation/view_models/prospects_view_model.dart';
import 'package:dash/presentation/widgets/common/custom_header.dart';
import 'package:dash/domain/entities/prospect_entity.dart';
import 'package:flutter/material.dart';
import 'package:window_manager/window_manager.dart';
import 'package:url_launcher/url_launcher.dart';

class ProspectsScreen extends StatefulWidget {
  final bool showHeader;

  const ProspectsScreen({
    super.key,
    this.showHeader = true,
  });

  @override
  State<ProspectsScreen> createState() => _ProspectsScreenState();
}

class _ProspectsScreenState extends State<ProspectsScreen> {
  late final AgentSearchViewModel _searchViewModel;
  late final ProspectsViewModel _viewModel;
  final TextEditingController _searchController = TextEditingController();
  final ValueNotifier<bool> _hasSearchText = ValueNotifier<bool>(false);
  int _selectedTabIndex = 1; // Prospects tab index
  bool _isFileDropdownOpen = false;
  final GlobalKey _dropdownKey = GlobalKey();
  OverlayEntry? _dropdownOverlayEntry;

  @override
  void initState() {
    super.initState();
    _viewModel = getIt<ProspectsViewModel>();
    if (widget.showHeader) {
      _searchViewModel = getIt<AgentSearchViewModel>();
    }
    _setupWindow();
    _viewModel.loadStoredProspects();
    _searchController.addListener(() {
      final value = _searchController.text.trim();
      _hasSearchText.value = value.isNotEmpty;
      if (value.length >= 3) {
        _viewModel.setSearchQuery(value);
      } else {
        _viewModel.setSearchQuery('');
      }
    });
  }

  Future<void> _setupWindow() async {
    await windowManager.setMaximizable(true);
  }

  void _handleTabSelected(int index) {
    if (index == 0) {
      Navigator.of(context).pushReplacementNamed(RouteNames.home);
      return;
    } else if (index == 1) {
      setState(() => _selectedTabIndex = index);
      return;
    } else if (index == 2) {
      Navigator.of(context).pushReplacementNamed(RouteNames.callPlan);
      return;
    } else if (index == 3) {
      Navigator.of(context).pushReplacementNamed(RouteNames.summary);
      return;
    }
  }

  @override
  void dispose() {
    _removeDropdownOverlay();
    _searchController.dispose();
    _hasSearchText.dispose();
    super.dispose();
  }

  void _removeDropdownOverlay() {
    _dropdownOverlayEntry?.remove();
    _dropdownOverlayEntry = null;
  }

  void _showDropdownOverlay() {
    _removeDropdownOverlay();
    
    final RenderBox? renderBox = _dropdownKey.currentContext?.findRenderObject() as RenderBox?;
    if (renderBox == null || _viewModel.uploadedFiles.isEmpty || _viewModel.prospects.isEmpty) {
      setState(() {
        _isFileDropdownOpen = false;
      });
      return;
    }
    
    final position = renderBox.localToGlobal(Offset.zero);
    final size = renderBox.size;
    final dropdownWidth = AppDimensions.width260(context);
    final dropdownTop = position.dy + size.height + 4;
    
    _dropdownOverlayEntry = OverlayEntry(
      builder: (context) => Stack(
        children: [
          // Backdrop to close dropdown on tap (excluding dropdown area)
          Positioned.fill(
            child: GestureDetector(
              behavior: HitTestBehavior.translucent,
              onTap: () {
                setState(() {
                  _isFileDropdownOpen = false;
                });
                _removeDropdownOverlay();
              },
              child: Container(
                color: Colors.transparent,
              ),
            ),
          ),
          // Dropdown positioned below the input field
          Positioned(
            left: position.dx,
            top: dropdownTop,
            width: dropdownWidth,
            child: GestureDetector(
              onTap: () {
                // Prevent backdrop from closing when clicking on dropdown
              },
              child: Material(
                elevation: 8,
                color: Colors.transparent,
                borderRadius: BorderRadius.circular(
                  AppDimensions.radius4(context),
                ),
                child: _buildDropdownOverlay(context),
              ),
            ),
          ),
        ],
      ),
    );
    
    Overlay.of(context).insert(_dropdownOverlayEntry!);
  }

  @override
  Widget build(BuildContext context) {
    Widget body;
    if (!widget.showHeader) {
      body = ListenableBuilder(
        listenable: _viewModel,
        builder: (context, child) {
          // Close dropdown if data becomes unavailable
          if (_isFileDropdownOpen && 
              (_viewModel.uploadedFiles.isEmpty || _viewModel.prospects.isEmpty)) {
            WidgetsBinding.instance.addPostFrameCallback((_) {
              if (mounted) {
                setState(() {
                  _isFileDropdownOpen = false;
                });
                _removeDropdownOverlay();
              }
            });
          }
          return _buildBody(context);
        },
      );
    } else {
      body = Scaffold(
        backgroundColor: AppColors.background,
        body: ListenableBuilder(
          listenable: _viewModel,
          builder: (context, child) {
            // Close dropdown if data becomes unavailable
            if (_isFileDropdownOpen && 
                (_viewModel.uploadedFiles.isEmpty || _viewModel.prospects.isEmpty)) {
              WidgetsBinding.instance.addPostFrameCallback((_) {
                if (mounted) {
                  setState(() {
                    _isFileDropdownOpen = false;
                  });
                  _removeDropdownOverlay();
                }
              });
            }
            return Column(
              children: [
                CustomHeader(
                  selectedTabIndex: _selectedTabIndex,
                  onTabSelected: _handleTabSelected,
                  searchViewModel: _searchViewModel,
                ),
                Expanded(
                  child: _buildBody(context),
                ),
              ],
            );
          },
        ),
      );
    }

    return body;
  }

  Widget _buildBody(BuildContext context) {
    return Padding(
      padding: AppDimensions.padding16(context),
      child: Container(
        decoration: BoxDecoration(
          color: AppColors.white,
          borderRadius: BorderRadius.circular(AppDimensions.radius12(context)),
          boxShadow: [
            BoxShadow(
              color: AppColors.black.withValues(alpha: 0.06),
              blurRadius: 8,
              offset: const Offset(0, 2),
            ),
          ],
        ),
        child: Column(
          children: [
            const SizedBox(height: 8),
            Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Image.asset(
                  AppAssets.prospectsTableviewIcon,
                  width: AppDimensions.iconSize20(context),
                  height: AppDimensions.iconSize20(context),
                  fit: BoxFit.contain,
                ),
                SizedBox(width: AppDimensions.spaceSm(context)),
                Text(
                  'Upload spreadsheet',
                  style: TextStyle(
                    fontSize: AppDimensions.fontSize16(context),
                    fontWeight: FontWeight.w600,
                    color: AppColors.textPrimary,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 4),
            Text(
              'Quickly add prospects via spreadsheet upload (XLSX or CSV)',
              style: TextStyle(
                fontSize: AppDimensions.fontSize13(context),
                color: AppColors.textSecondary,
              ),
            ),
            const SizedBox(height: 4),
            Text(
              'Upload multiple Excel or CSV files. Each file\'s data can be viewed individually using the file selector dropdown.',
              style: TextStyle(
                fontSize: AppDimensions.fontSize10(context),
                color: AppColors.textSecondary,
              ),
            ),
            SizedBox(height: AppDimensions.spaceMd(context)),
            SizedBox(
              height: AppDimensions.height40(context),
              width: AppDimensions.width150(context),
              child: ElevatedButton(
                onPressed: () async {
                  await _viewModel.pickAndParseProspects();
                  if (!mounted) return;
                  _searchController.clear();
                  final error = _viewModel.errorMessage;
                  if (error == null || error.isEmpty) return;
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(
                      content: Text(error),
                      backgroundColor: AppColors.error,
                    ),
                  );
                },
                style: ElevatedButton.styleFrom(
                  backgroundColor: AppColors.primaryBlueDark,
                  foregroundColor: AppColors.white,
                  padding: EdgeInsets.symmetric(
                    horizontal: AppDimensions.spaceLg(context),
                  ),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(
                      AppDimensions.radius8(context),
                    ),
                  ),
                ),
                child: Text(
                  'Browse Files',
                  style: TextStyle(
                    fontSize: AppDimensions.fontSize14(context),
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
            ),
            SizedBox(height: AppDimensions.spaceXl(context)),
            Padding(
              padding: EdgeInsets.symmetric(horizontal: AppDimensions.spaceLg(context)),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                crossAxisAlignment: CrossAxisAlignment.center,
                children: [
                  if (_viewModel.prospects.isNotEmpty)
                    SizedBox(
                      width: AppDimensions.width300(context),
                      height: AppDimensions.height44(context),
                      child: TextField(
                        enabled: _viewModel.prospects.isNotEmpty,
                        controller: _searchController,
                        style: TextStyle(
                          fontSize: AppDimensions.fontSize16(context),
                        ),
                        decoration: InputDecoration(
                          hintText: 'Agency or Address or City or County or Zip',
                          hintStyle: TextStyle(
                            fontSize: AppDimensions.fontSize12(context),
                            color: AppColors.textSecondary,
                          ),
                          prefixIcon: Icon(
                            Icons.search,
                            size: AppDimensions.iconSize18(context),
                            color: AppColors.textSecondary,
                          ),
                        suffixIcon: ValueListenableBuilder<bool>(
                          valueListenable: _hasSearchText,
                          builder: (context, hasText, child) {
                            if (!hasText) return const SizedBox.shrink();
                            return IconButton(
                              icon: Icon(
                                Icons.close,
                                size: AppDimensions.iconSize18(context),
                                color: AppColors.textSecondary,
                              ),
                              onPressed: () {
                                _searchController.clear();
                                _viewModel.setSearchQuery('');
                              },
                            );
                          },
                        ),
                          prefixIconConstraints: BoxConstraints(
                            minWidth: AppDimensions.width50(context),
                            minHeight: AppDimensions.height40(context),
                          ),
                          border: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(
                              AppDimensions.radius12(context),
                            ),
                            borderSide: BorderSide(
                              color: AppColors.borderLight,
                            ),
                          ),
                          enabledBorder: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(
                              AppDimensions.radius12(context),
                            ),
                            borderSide: BorderSide(
                              color: AppColors.borderLight,
                            ),
                          ),
                          isDense: true,
                          contentPadding: EdgeInsets.symmetric(
                            vertical: AppDimensions.spaceSm(context),
                            horizontal: AppDimensions.spaceSm(context),
                          ),
                        ),
                      ),
                    )
                  else
                    const Spacer(),
                  if (_viewModel.uploadedFiles.isNotEmpty && _viewModel.prospects.isNotEmpty)
                    Row(
                      children: [
                        // File selection dropdown
                        _buildFileSelectorDropdown(context),
                        SizedBox(width: AppDimensions.spaceSm(context)),
                        // Delete button
                        OutlinedButton(
                        onPressed: _viewModel.prospects.isEmpty || _viewModel.selectedFileName == null
                            ? null
                            : () {
                                _showDeleteDialog(context);
                              },
                        style: OutlinedButton.styleFrom(
                          foregroundColor: _viewModel.prospects.isEmpty || _viewModel.selectedFileName == null
                              ? AppColors.textSecondary
                              : AppColors.error,
                          side: BorderSide(
                            color: _viewModel.prospects.isEmpty || _viewModel.selectedFileName == null
                                ? AppColors.borderLight
                                : AppColors.error,
                          ),
                          padding: EdgeInsets.symmetric(
                            horizontal: AppDimensions.spaceLg(context),
                            vertical: AppDimensions.spaceSm(context),
                          ),
                          minimumSize: Size(
                            AppDimensions.width150(context),
                            AppDimensions.height44(context),
                          ),
                          fixedSize: Size(
                            AppDimensions.width150(context),
                            AppDimensions.height44(context),
                          ),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(
                              AppDimensions.radius6(context),
                            ),
                          ),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            const Text('Delete'),
                            SizedBox(width: AppDimensions.spaceSm(context)),
                            Icon(
                              Icons.delete_outline,
                              size: AppDimensions.iconSize18(context),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            SizedBox(height: AppDimensions.spaceMd(context)),
            _buildTableHeader(context),
            SizedBox(height: AppDimensions.spaceSm(context)),
            Expanded(child: _buildTableBody(context)),
            // Show footer if there are any items
            if (_viewModel.totalCount > 0)
              _buildFooter(context),
          ],
        ),
      ),
    );
  }

  Widget _buildTableHeader(BuildContext context) {
    return Container(
      width: double.infinity,
      color: AppColors.prospectsTableHeader,
      padding: EdgeInsets.symmetric(
        horizontal: AppDimensions.spaceLg(context),
        vertical: AppDimensions.spaceMd(context),
      ),
      child: Row(
        children: [
          _buildHeaderCell(
            context,
            'Agency',
            trailing: _viewModel.prospects.length < 2
                ? null
                : IconButton(
                    icon: Icon(
                      _viewModel.agencySortOrder == null
                          ? Icons.filter_list
                          : _viewModel.agencySortOrder == true
                              ? Icons.arrow_upward
                              : Icons.arrow_downward,
                      color: AppColors.textSecondary,
                    ),
                    onPressed: _viewModel.toggleAgencySort,
                    padding: EdgeInsets.zero,
                    constraints: const BoxConstraints(),
                    iconSize: AppDimensions.iconSize18(context),
                    splashRadius: AppDimensions.iconSize20(context),
                  ),
          ),
          SizedBox(width: AppDimensions.spaceXs(context)),
          _buildHeaderCell(context, 'Contact', flex: 1),
          _buildHeaderCell(context, 'Rank', flex: 1, alignment: Alignment.topCenter, removeHorizontalPadding: true),
          SizedBox(width: AppDimensions.spaceXs(context)),
          _buildHeaderCell(context, 'Address', flex: 1),
          _buildHeaderCell(
            context,
            'City',
            flex: 1,
            trailing: _viewModel.prospects.length < 2
                ? null
                : IconButton(
                    icon: Icon(
                      _viewModel.citySortOrder == null
                          ? Icons.filter_list
                          : _viewModel.citySortOrder == true
                              ? Icons.arrow_upward
                              : Icons.arrow_downward,
                      color: AppColors.textSecondary,
                    ),
                    onPressed: _viewModel.toggleCitySort,
                    padding: EdgeInsets.zero,
                    constraints: const BoxConstraints(),
                    iconSize: AppDimensions.iconSize18(context),
                    splashRadius: AppDimensions.iconSize20(context),
                  ),
          ),
          _buildHeaderCell(context, 'State', flex: 1, alignment: Alignment.topCenter, removeHorizontalPadding: true),
          _buildHeaderCell(
            context,
            'County',
            flex: 1,
            trailing: _viewModel.prospects.length < 2
                ? null
                : IconButton(
                    icon: Icon(
                      _viewModel.countySortOrder == null
                          ? Icons.filter_list
                          : _viewModel.countySortOrder == true
                              ? Icons.arrow_upward
                              : Icons.arrow_downward,
                      color: AppColors.textSecondary,
                    ),
                    onPressed: _viewModel.toggleCountySort,
                    padding: EdgeInsets.zero,
                    constraints: const BoxConstraints(),
                    iconSize: AppDimensions.iconSize18(context),
                    splashRadius: AppDimensions.iconSize20(context),
                  ),
          ),
          _buildHeaderCell(
            context,
            'Zip',
            flex: 1,
            removeHorizontalPadding: true,
            trailing: _viewModel.prospects.length < 2
                ? null
                : IconButton(
                    icon: Icon(
                      _viewModel.zipSortOrder == null
                          ? Icons.filter_list
                          : _viewModel.zipSortOrder == true
                              ? Icons.arrow_upward
                              : Icons.arrow_downward,
                      color: AppColors.textSecondary,
                    ),
                    onPressed: _viewModel.toggleZipSort,
                    padding: EdgeInsets.zero,
                    constraints: const BoxConstraints(),
                    iconSize: AppDimensions.iconSize18(context),
                    splashRadius: AppDimensions.iconSize20(context),
                  ),
          ),
          _buildHeaderCell(context, 'Phone', flex: 1, removeHorizontalPadding: true),
          _buildHeaderCell(context, 'Email', flex: 2),
          SizedBox(width: AppDimensions.spaceXs(context)),
          _buildHeaderCell(context, 'Note', flex: 2),
          Expanded(
            flex: 1,
            child: Padding(
              padding: EdgeInsets.only(right: AppDimensions.spaceXs(context)),
              child: Align(
                alignment: Alignment.topRight,
                child: Text(
                  'Map',
                  style: TextStyle(
                    fontSize: AppDimensions.fontSize12(context),
                    fontWeight: FontWeight.w600,
                    color: AppColors.textSecondary,
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildTableBody(BuildContext context) {
    if (_viewModel.isLoading) {
      return const Center(child: CircularProgressIndicator());
    }
    if (_viewModel.prospects.isEmpty) {
      return Center(
        child: Text(
          'No data available to show',
          style: TextStyle(
            fontSize: AppDimensions.fontSize14(context),
            color: AppColors.textSecondary,
          ),
        ),
      );
    }
    if (_viewModel.pagedProspects.isEmpty) {
      return Center(
        child: Text(
          'Agent not found',
          style: TextStyle(
            fontSize: AppDimensions.fontSize14(context),
            color: AppColors.textSecondary,
          ),
        ),
      );
    }
    return ListView.separated(
      padding: EdgeInsets.zero,
      itemCount: _viewModel.pagedProspects.length,
      separatorBuilder: (_, __) => Divider(color: AppColors.borderLight),
      itemBuilder: (context, index) {
        final prospect = _viewModel.pagedProspects[index];
        return Padding(
          padding: EdgeInsets.symmetric(
            horizontal: AppDimensions.spaceLg(context),
          ),
          child: IntrinsicHeight(
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                _buildCell(context, prospect.agency),
                SizedBox(width: AppDimensions.spaceXs(context)),
                _buildCell(context, prospect.contact, flex: 1),
                _buildCell(context, prospect.rank, flex: 1, alignment: Alignment.topCenter, removeHorizontalPadding: true),
                SizedBox(width: AppDimensions.spaceXs(context)),
                _buildCell(context, prospect.address, flex: 1),
                _buildCell(context, prospect.city, flex: 1),
                _buildCell(context, prospect.state, flex: 1, alignment: Alignment.topCenter, removeHorizontalPadding: true),
                _buildCell(context, prospect.county, flex: 1),
                _buildCell(context, prospect.zip, flex: 1, removeHorizontalPadding: true),
                _buildCell(context, prospect.phone, flex: 1, removeHorizontalPadding: true),
                _buildCell(context, prospect.email, flex: 2),
                SizedBox(width: AppDimensions.spaceXs(context)),
                _buildCell(context, prospect.note, flex: 2),
              _buildActionCell(context, prospect, flex: 1),
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _buildFileSelectorDropdown(BuildContext context) {
    final isEnabled = _viewModel.uploadedFiles.isNotEmpty && _viewModel.prospects.isNotEmpty;
    final selectedFile = _viewModel.selectedFileName;
    
    return SizedBox(
      key: _dropdownKey,
      width: AppDimensions.width260(context),
      height: AppDimensions.height44(context),
      child: GestureDetector(
        onTap: isEnabled
            ? () {
                setState(() {
                  _isFileDropdownOpen = !_isFileDropdownOpen;
                });
                if (_isFileDropdownOpen) {
                  WidgetsBinding.instance.addPostFrameCallback((_) {
                    _showDropdownOverlay();
                  });
                } else {
                  _removeDropdownOverlay();
                }
              }
            : null,
        child: Container(
          decoration: BoxDecoration(
            border: Border.all(
              color: AppColors.textMuted.withValues(alpha: 0.3),
              width: 1,
            ),
            borderRadius: BorderRadius.circular(
              AppDimensions.radius4(context),
            ),
            color: AppColors.white,
          ),
          padding: EdgeInsets.symmetric(
            horizontal: AppDimensions.spaceSm(context),
          ),
          child: Row(
            children: [
              Expanded(
                child: Text(
                  selectedFile ?? 'Select File',
                  style: TextStyle(
                    fontSize: AppDimensions.fontSize14(context),
                    color: isEnabled && selectedFile != null
                        ? AppColors.textBlack87
                        : AppColors.textSecondary,
                  ),
                  overflow: TextOverflow.ellipsis,
                ),
              ),
              Icon(
                _isFileDropdownOpen
                    ? Icons.keyboard_arrow_up
                    : Icons.keyboard_arrow_down,
                size: 20,
                color: isEnabled
                    ? AppColors.textBlack87
                    : AppColors.textSecondary,
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildDropdownOverlay(BuildContext context) {
    final selectedFile = _viewModel.selectedFileName;
    
    return Container(
      decoration: BoxDecoration(
        border: Border.all(
          color: AppColors.textMuted.withValues(alpha: 0.3),
          width: 1,
        ),
        borderRadius: BorderRadius.circular(
          AppDimensions.radius4(context),
        ),
        color: AppColors.white,
        boxShadow: [
          BoxShadow(
            color: AppColors.black.withValues(alpha: 0.1),
            blurRadius: 4,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      constraints: const BoxConstraints(
        maxHeight: 300,
      ),
      child: ListView.separated(
        shrinkWrap: true,
        physics: const ClampingScrollPhysics(),
        padding: EdgeInsets.zero,
        itemCount: _viewModel.uploadedFiles.length,
        separatorBuilder: (context, index) => Divider(
          height: 1,
          thickness: 1,
          color: AppColors.textMuted.withValues(alpha: 0.2),
        ),
        itemBuilder: (context, index) {
          final fileName = _viewModel.uploadedFiles[index];
          final isSelected = fileName == selectedFile;
          return InkWell(
            onTap: () {
              setState(() {
                _isFileDropdownOpen = false;
              });
              _removeDropdownOverlay();
              _viewModel.setSelectedFile(fileName);
              _searchController.clear();
            },
            child: Container(
              width: double.infinity,
              padding: AppDimensions.padding10(context),
              color: isSelected
                  ? AppColors.primaryBlue.withValues(alpha: 0.05)
                  : AppColors.white,
              child: Row(
                children: [
                  Expanded(
                    child: Text(
                      fileName,
                      style: TextStyle(
                        fontSize: AppDimensions.fontSize14(context),
                        color: isSelected
                            ? AppColors.primaryBlue
                            : AppColors.textBlack87,
                        fontWeight: isSelected
                            ? FontWeight.w600
                            : FontWeight.normal,
                      ),
                      overflow: TextOverflow.ellipsis,
                    ),
                  ),
                  if (isSelected)
                    Icon(
                      Icons.check,
                      size: 18,
                      color: AppColors.primaryBlue,
                    ),
                ],
              ),
            ),
          );
        },
      ),
    );
  }

  Future<void> _showDeleteDialog(BuildContext context) async {
    final fileName = _viewModel.selectedFileName;
    if (fileName == null) return;
    
    await showDialog<void>(
      context: context,
      barrierDismissible: true,
      builder: (context) {
        return AlertDialog(
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(AppDimensions.radius12(context)),
          ),
          title: Text(
            'Do you want to delete this file\'s data?',
            style: TextStyle(
              fontSize: AppDimensions.fontSize14(context),
              fontWeight: FontWeight.w600,
              color: AppColors.textPrimary,
            ),
          ),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'File: $fileName',
                style: TextStyle(
                  fontSize: AppDimensions.fontSize12(context),
                  fontWeight: FontWeight.w600,
                  color: AppColors.textPrimary,
                ),
              ),
              SizedBox(height: AppDimensions.spaceSm(context)),
              Text(
                'This will permanently remove all records from this file.',
                style: TextStyle(
                  fontSize: AppDimensions.fontSize12(context),
                  color: AppColors.textSecondary,
                ),
              ),
            ],
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(context).pop(),
              style: TextButton.styleFrom(
                foregroundColor: AppColors.textSecondary,
                backgroundColor: AppColors.backgroundLight,
                padding: EdgeInsets.symmetric(
                  horizontal: AppDimensions.spaceLg(context),
                  vertical: AppDimensions.spaceSm(context),
                ),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(
                    AppDimensions.radius6(context),
                  ),
                ),
              ),
              child: Text(
                'Cancel',
                style: TextStyle(
                  fontSize: AppDimensions.fontSize12(context),
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
            TextButton(
              onPressed: () {
                _searchController.clear();
                _viewModel.clearProspects();
                Navigator.of(context).pop();
              },
              style: TextButton.styleFrom(
                foregroundColor: AppColors.white,
                backgroundColor: AppColors.deleteAllButton,
                padding: EdgeInsets.symmetric(
                  horizontal: AppDimensions.spaceLg(context),
                  vertical: AppDimensions.spaceSm(context),
                ),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(
                    AppDimensions.radius6(context),
                  ),
                ),
              ),
              child: Text(
                'Delete',
                style: TextStyle(
                  fontSize: AppDimensions.fontSize12(context),
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
          ],
        );
      },
    );
  }

  Widget _buildHeaderCell(
    BuildContext context,
    String value, {
    int flex = 2,
    Alignment alignment = Alignment.topLeft,
    Widget? trailing,
    bool removeHorizontalPadding = false,
  }) {
    return Expanded(
      flex: flex,
      child: Padding(
        padding: EdgeInsets.symmetric(
          horizontal: removeHorizontalPadding ? 0 : AppDimensions.spaceXs(context),
          vertical: AppDimensions.spaceXs(context) / 2,
        ),
        child: Align(
          alignment: alignment,
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                value,
                style: TextStyle(
                  fontSize: AppDimensions.fontSize12(context),
                  fontWeight: FontWeight.w600,
                  color: AppColors.textSecondary,
                ),
              ),
              if (trailing != null) ...[
                SizedBox(width: AppDimensions.spaceXs(context)),
                trailing,
              ],
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildCell(
    BuildContext context,
    String value, {
    int flex = 2,
    Alignment alignment = Alignment.topLeft,
    bool removeHorizontalPadding = false,
  }) {
    final isCenter = alignment == Alignment.center || alignment == Alignment.topCenter;
    final isRight = alignment == Alignment.topRight || alignment == Alignment.centerRight;
    final textAlign = isCenter
        ? TextAlign.center
        : isRight
            ? TextAlign.right
            : TextAlign.left;
    return Expanded(
      flex: flex,
      child: Padding(
        padding: EdgeInsets.symmetric(
          horizontal: removeHorizontalPadding ? 0 : AppDimensions.spaceXs(context),
          vertical: AppDimensions.spaceXs(context) / 2,
        ),
        child: Align(
          alignment: alignment,
          child: Text(
            value,
            maxLines: 3,
            softWrap: true,
            overflow: TextOverflow.ellipsis,
            textAlign: textAlign,
            style: TextStyle(
              fontSize: AppDimensions.fontSize12(context),
              color: AppColors.textPrimary,
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildActionCell(
    BuildContext context,
    ProspectEntity prospect, {
    int flex = 2,
  }) {
    return Expanded(
      flex: flex,
      child: Padding(
        padding: EdgeInsets.only(right: AppDimensions.spaceSm(context)),
        child: Align(
          alignment: Alignment.topRight,
          child: IconButton(
            icon: const Icon(Icons.location_on, color: AppColors.primaryBlueDark),
            onPressed: () async {
              final addressParts = [
                prospect.address,
                prospect.state,
                prospect.country,
              ].where((part) => part.trim().isNotEmpty).toList();
              if (addressParts.isEmpty) return;
              final query = Uri.encodeComponent(addressParts.join(', '));
              final uri = Uri.parse('https://www.google.com/maps/search/?api=1&query=$query');
              if (await canLaunchUrl(uri)) {
                await launchUrl(uri, mode: LaunchMode.externalApplication);
              }
            },
          ),
        ),
      ),
    );
  }

  Widget _buildFooter(BuildContext context) {
    final total = _viewModel.totalCount;
    final isShowingAll = _viewModel.isShowingAll;
    final currentPage = _viewModel.currentPage;
    final totalPages = _viewModel.totalPages;
    // Calculate actual items shown: min of pageSize and total, or total if showing all
    final itemsShown = isShowingAll 
        ? total 
        : (_viewModel.pagedProspects.length);

    return Container(
      padding: EdgeInsets.symmetric(
        horizontal: AppDimensions.spaceLg(context),
        vertical: AppDimensions.spaceSm(context),
      ),
      decoration: BoxDecoration(
        color: AppColors.white,
        borderRadius: BorderRadius.vertical(
          bottom: Radius.circular(AppDimensions.radius12(context)),
        ),
        boxShadow: [
          BoxShadow(
            color: AppColors.black.withValues(alpha: 0.04),
            blurRadius: 6,
            offset: const Offset(0, -1),
          ),
        ],
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              _buildPageSizeDropdown(context),
              SizedBox(height: AppDimensions.spaceXs(context)),
              Text(
                isShowingAll
                    ? 'Showing all $total results'
                    : 'Showing $itemsShown results out of $total',
                style: TextStyle(
                  fontSize: AppDimensions.fontSize12(context),
                  color: AppColors.textSecondary,
                ),
              ),
            ],
          ),
          if (!isShowingAll && totalPages > 1) _buildPagination(context, currentPage, totalPages),
        ],
      ),
    );
  }

  Widget _buildPageSizeDropdown(BuildContext context) {
    return Container(
      width: AppDimensions.width100(context),
      height: AppDimensions.height38(context),
      padding: EdgeInsets.symmetric(horizontal: AppDimensions.spaceSm(context)),
      decoration: BoxDecoration(
        border: Border.all(color: AppColors.borderLight),
        borderRadius: BorderRadius.circular(AppDimensions.radius4(context)),
      ),
      child: DropdownButton<dynamic>(
        value: _viewModel.isShowingAll ? 'All' : _viewModel.pageSize,
        isExpanded: true,
        style: TextStyle(
          fontSize: AppDimensions.fontSize22(context),
          fontWeight: FontWeight.w400,
          color: AppColors.textPrimary,
        ),
        underline: const SizedBox.shrink(),
        icon: Icon(
          Icons.arrow_drop_down,
          size: AppDimensions.iconSize20(context),
          color: AppColors.dropdownIconColor,
        ),
        items: const [10, 25, 50, 100, 'All']
            .map(
              (value) => DropdownMenuItem<dynamic>(
                value: value,
                child: Text(
                  value.toString(),
                  style: TextStyle(
                    fontSize: AppDimensions.fontSize12(context),
                    fontWeight: FontWeight.w600,
                    color: AppColors.textPrimary,
                  ),
                ),
              ),
            )
            .toList(),
        onChanged: (value) {
          if (value == null) return;
          _viewModel.setPageSize(value);
        },
      ),
    );
  }

  Widget _buildPagination(
    BuildContext context,
    int currentPage,
    int totalPages,
  ) {
    final pages = _visiblePages(currentPage, totalPages);
    return Row(
      children: [
        IconButton(
          onPressed: currentPage > 1
              ? () => _viewModel.setPage(currentPage - 1)
              : null,
          icon: const Icon(Icons.chevron_left),
          color: currentPage > 1
              ? AppColors.primaryBlueDark
              : AppColors.textTertiary,
        ),
        ...pages.map((page) {
          if (page == -1) {
            return Padding(
              padding: EdgeInsets.symmetric(horizontal: AppDimensions.spaceXs(context)),
              child: Text(
                '...',
                style: TextStyle(
                  fontSize: AppDimensions.fontSize12(context),
                  color: AppColors.textSecondary,
                ),
              ),
            );
          }
          final isActive = page == currentPage;
          return Padding(
            padding: EdgeInsets.symmetric(horizontal: AppDimensions.spaceXs(context) / 2),
            child: InkWell(
              onTap: () => _viewModel.setPage(page),
              child: Container(
                width: AppDimensions.width32(context),
                height: AppDimensions.height32(context),
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: isActive
                      ? AppColors.primaryBlueDark
                      : AppColors.backgroundLight,
                  borderRadius: BorderRadius.circular(AppDimensions.radius4(context)),
                ),
                child: Text(
                  page.toString(),
                  style: TextStyle(
                    fontSize: AppDimensions.fontSize12(context),
                    fontWeight: FontWeight.w500,
                    color: isActive ? AppColors.white : AppColors.textSecondary,
                  ),
                ),
              ),
            ),
          );
        }),
        IconButton(
          onPressed: currentPage < totalPages
              ? () => _viewModel.setPage(currentPage + 1)
              : null,
          icon: const Icon(Icons.chevron_right),
          color: currentPage < totalPages
              ? AppColors.primaryBlueDark
              : AppColors.textTertiary,
        ),
      ],
    );
  }

  List<int> _visiblePages(int currentPage, int totalPages) {
    if (totalPages <= 6) {
      return List<int>.generate(totalPages, (index) => index + 1);
    }

    if (currentPage >= totalPages - 2) {
      return _dedupePreserveOrder([
        1,
        2,
        -1,
        totalPages - 3,
        totalPages - 2,
        totalPages - 1,
        totalPages,
      ]);
    }

    final start = currentPage.clamp(1, totalPages - 4);
    return _dedupePreserveOrder([
      start,
      start + 1,
      start + 2,
      start + 3,
      -1, // ellipsis
      totalPages - 1,
      totalPages,
    ]);
  }

  List<int> _dedupePreserveOrder(List<int> items) {
    final seen = <int>{};
    final result = <int>[];
    for (final item in items) {
      if (item <= 0 && item != -1) continue;
      if (seen.add(item)) {
        result.add(item);
      }
    }
    return result;
  }
}
