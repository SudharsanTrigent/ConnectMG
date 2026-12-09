import 'package:dash/core/constants/app_colors.dart';
import 'package:dash/core/services/dependency_injection.dart';
import 'package:dash/core/themes/app_dimensions.dart';
import 'package:dash/presentation/view_models/notes_view_model.dart';
import 'package:dash/presentation/view_models/summary_view_model.dart';
import 'package:dash/presentation/widgets/common/loading_indicator.dart';
import 'package:flutter/material.dart';

class NotesScreen extends StatefulWidget {
  final bool showHeader;
  final VoidCallback? onBack;

  const NotesScreen({
    super.key,
    this.showHeader = true,
    this.onBack,
  });

  @override
  State<NotesScreen> createState() => _NotesScreenState();
}

class _NotesScreenState extends State<NotesScreen> {
  late final NotesViewModel _viewModel;
  SummaryViewModel? _summaryViewModel;
  final TextEditingController _notesController = TextEditingController();
  bool _isReasonDropdownOpen = false;

  @override
  void initState() {
    super.initState();
    _viewModel = getIt<NotesViewModel>();
    // Initialize SummaryViewModel lazily to avoid initialization errors
    try {
      _summaryViewModel = getIt<SummaryViewModel>();
    } catch (e) {
      print('NotesScreen: Could not initialize SummaryViewModel: $e');
      _summaryViewModel = null;
    }
    _viewModel.addListener(_onViewModelChanged);
    // Only call onScreenLoad if this is a standalone screen (with header)
    // If used in MainLayout (showHeader: false), MainLayout will handle it
    if (widget.showHeader) {
      _viewModel.onScreenLoad();
    }
    _notesController.text = _viewModel.notesText;
  }

  void _onViewModelChanged() {
    if (mounted) {
      // Only update if the text actually changed to avoid unnecessary cursor jumps
      if (_notesController.text != _viewModel.notesText) {
        // Save cursor position before updating
        final selection = _notesController.selection;
        final cursorPosition = selection.baseOffset;
        
        setState(() {
          _notesController.text = _viewModel.notesText;
          
          // Restore cursor position if it's still valid
          if (cursorPosition >= 0 && cursorPosition <= _notesController.text.length) {
            _notesController.selection = TextSelection.collapsed(offset: cursorPosition);
          } else if (_notesController.text.isNotEmpty) {
            // If cursor position is invalid, place it at the end
            _notesController.selection = TextSelection.collapsed(offset: _notesController.text.length);
          }
        });
      }
    }
  }

  @override
  void dispose() {
    _viewModel.removeListener(_onViewModelChanged);
    _notesController.dispose();
    // Don't dispose the view model here - it's a singleton shared with MainLayout
    // The view model will be disposed when the app shuts down
    super.dispose();
  }

  /// Show checkout confirmation modal when navigating away from notes screen
  /// Returns true if user confirmed checkout, false if cancelled or not needed
  Future<bool> showCheckoutConfirmationIfNeeded(BuildContext context) async {
    if (_summaryViewModel == null) {
      // Try to initialize if not already done
      try {
        _summaryViewModel = getIt<SummaryViewModel>();
      } catch (e) {
        print('NotesScreen: Could not get SummaryViewModel for checkout: $e');
        return false;
      }
    }
    
    // Only show confirmation if user is checked in and has added notes
    if (_summaryViewModel == null || 
        !_summaryViewModel!.isCheckedIn || 
        _viewModel.notesAddedWhileCheckedIn == 0) {
      return false;
    }
    
    bool? shouldCheckout = false;
    
    await showDialog<void>(
      context: context,
      barrierDismissible: true,
      builder: (context) {
        return AlertDialog(
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(AppDimensions.radius12(context)),
          ),
          title: Text(
            'Check Out',
            style: TextStyle(
              fontSize: AppDimensions.fontSize14(context),
              fontWeight: FontWeight.w600,
              color: AppColors.textPrimary,
            ),
          ),
          content: Text(
            'Would you like to check out now ?',
            style: TextStyle(
              fontSize: AppDimensions.fontSize12(context),
              color: AppColors.textSecondary,
            ),
          ),
          actions: [
            TextButton(
              onPressed: () {
                Navigator.of(context).pop();
                // Reset the counter even on cancel since we've shown the popup
                _viewModel.resetNotesAddedWhileCheckedIn();
              },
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
              onPressed: () async {
                Navigator.of(context).pop();
                // User confirmed - perform checkout
                shouldCheckout = true;
                if (_summaryViewModel != null) {
                  await _summaryViewModel!.manualCheckOut();
                }
                // Reset the counter after checkout
                _viewModel.resetNotesAddedWhileCheckedIn();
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
                'Confirm',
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
    
    return shouldCheckout ?? false;
  }


  @override
  Widget build(BuildContext context) {
    if (!widget.showHeader) {
      // Return just the body when used in MainLayout
      return buildBody();
    }

    return Scaffold(
      backgroundColor: AppColors.background,
      body: buildBody(),
    );
  }

  Widget buildBody() {
    return ListenableBuilder(
      listenable: _viewModel,
      builder: (context, child) {
        return Stack(
          children: [
            Padding(
              padding: AppDimensions.padding10(context),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Left Panel: Previous Notes (60% width)
                  Expanded(
                    flex: 60,
                    child: Container(
                      decoration: BoxDecoration(
                        color: AppColors.white,
                        borderRadius: BorderRadius.circular(
                          AppDimensions.radius12(context),
                        ),
                        boxShadow: [
                          BoxShadow(
                            color: AppColors.black.withValues(alpha: 0.06),
                            blurRadius: 6,
                            offset: const Offset(0, 2),
                          ),
                        ],
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          // Header
                          Padding(
                            padding: AppDimensions.padding10(context),
                            child: Text(
                              _viewModel.previousNotes.isEmpty
                                  ? 'Previous Notes'
                                  : 'Previous Notes (${_viewModel.previousNotes.length})',
                              style: TextStyle(
                                fontSize: AppDimensions.fontSize16(context),
                                fontWeight: FontWeight.w600,
                                color: AppColors.textBlack87,
                              ),
                            ),
                          ),
                          const Divider(height: 1),
                          // Notes List
                          Expanded(
                            child: _viewModel.previousNotes.isEmpty
                                ? Center(
                                    child: Text(
                                      'No previous notes',
                                      style: TextStyle(
                                        fontSize: AppDimensions.fontSize14(context),
                                        color: AppColors.textMuted,
                                      ),
                                    ),
                                  )
                                : ListView.builder(
                                    padding: EdgeInsets.zero,
                                    itemCount: _viewModel.previousNotes.length,
                                    itemBuilder: (context, index) {
                                      final note = _viewModel.previousNotes[index];
                                      return _buildPreviousNoteItem(note);
                                    },
                                  ),
                          ),
                        ],
                      ),
                    ),
                  ),
                  SizedBox(width: AppDimensions.spaceMd(context)),
                  // Right Panel: Add Notes (40% width)
                  Expanded(
                    flex: 40,
                    child: Container(
                      decoration: BoxDecoration(
                        color: AppColors.white,
                        borderRadius: BorderRadius.circular(
                          AppDimensions.radius12(context),
                        ),
                        boxShadow: [
                          BoxShadow(
                            color: AppColors.black.withValues(alpha: 0.06),
                            blurRadius: 6,
                            offset: const Offset(0, 2),
                          ),
                        ],
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          // Scrollable content area
                          Expanded(
                            child: SingleChildScrollView(
                              padding: AppDimensions.padding10(context),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  // Header
                                  Text(
                                    'Add Notes',
                                    style: TextStyle(
                                      fontSize: AppDimensions.fontSize16(context),
                                      fontWeight: FontWeight.w600,
                                      color: AppColors.textBlack87,
                                    ),
                                  ),
                                  const SizedBox(height: 10),
                                  // Note Text Area
                                  Text(
                                    'Note',
                                    style: TextStyle(
                                      fontSize: AppDimensions.fontSize14(context),
                                      fontWeight: FontWeight.w500,
                                      color: AppColors.textBlack87,
                                    ),
                                  ),
                                  const SizedBox(height: 4),
                                  Container(
                                    height: 100,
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
                                    child: TextField(
                                      controller: _notesController,
                                      maxLines: null,
                                      expands: true,
                                      onChanged: (value) {
                                        _viewModel.updateNotes(value);
                                      },
                                      decoration: InputDecoration(
                                        hintText: 'Enter your notes here...',
                                        border: InputBorder.none,
                                        enabledBorder: InputBorder.none,
                                        focusedBorder: InputBorder.none,
                                        contentPadding: AppDimensions.padding10(context),
                                        hintStyle: TextStyle(
                                          fontSize: AppDimensions.fontSize14(context),
                                          color: AppColors.textMuted,
                                        ),
                                      ),
                                      style: TextStyle(
                                        fontSize: AppDimensions.fontSize14(context),
                                        color: AppColors.textBlack87,
                                      ),
                                    ),
                                  ),
                                  const SizedBox(height: 10),
                                  // Elevate Checkbox
                                  Row(
                                    children: [
                                      Checkbox(
                                        value: _viewModel.isElevate,
                                        onChanged: (value) {
                                          _viewModel.updateElevate(value ?? false);
                                        },
                                        activeColor: AppColors.primaryBlue,
                                        materialTapTargetSize: MaterialTapTargetSize.shrinkWrap,
                                        visualDensity: VisualDensity.compact,
                                      ),
                                      Text(
                                        'Elevate',
                                        style: TextStyle(
                                          fontSize: AppDimensions.fontSize14(context),
                                          color: AppColors.textBlack87,
                                        ),
                                      ),
                                    ],
                                  ),
                                  const SizedBox(height: 10),
                                  // Reason Dropdown
                                  Text(
                                    'Reason',
                                    style: TextStyle(
                                      fontSize: AppDimensions.fontSize14(context),
                                      fontWeight: FontWeight.w500,
                                      color: AppColors.textBlack87,
                                    ),
                                  ),
                                  const SizedBox(height: 6),
                                  // Custom inline dropdown that expands below the field
                                  Column(
                                    crossAxisAlignment: CrossAxisAlignment.stretch,
                                    children: [
                                      // Dropdown trigger button
                                      GestureDetector(
                                        onTap: () {
                                          setState(() {
                                            _isReasonDropdownOpen = !_isReasonDropdownOpen;
                                          });
                                        },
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
                                          padding: AppDimensions.padding10(context),
                                          child: Builder(
                                            builder: (context) {
                                              final selectedOption = NotesViewModel.reasonOptions.firstWhere(
                                                (option) => option['value'] == _viewModel.selectedReason,
                                                orElse: () => NotesViewModel.reasonOptions.first,
                                              );
                                              return Row(
                                                children: [
                                                  Icon(
                                                    selectedOption['icon'] as IconData,
                                                    size: 18,
                                                    color: AppColors.textBlack87,
                                                  ),
                                                  const SizedBox(width: 8),
                                                  Expanded(
                                                    child: Text(
                                                      selectedOption['value'] as String,
                                                      style: TextStyle(
                                                        fontSize: AppDimensions.fontSize14(context),
                                                        color: AppColors.textBlack87,
                                                      ),
                                                      overflow: TextOverflow.ellipsis,
                                                    ),
                                                  ),
                                                  Icon(
                                                    _isReasonDropdownOpen
                                                        ? Icons.keyboard_arrow_up
                                                        : Icons.keyboard_arrow_down,
                                                    size: 20,
                                                    color: AppColors.textBlack87,
                                                  ),
                                                ],
                                              );
                                            },
                                          ),
                                        ),
                                      ),
                                      // Dropdown options list (shown inline when open)
                                      if (_isReasonDropdownOpen) ...[
                                        const SizedBox(height: 4),
                                        Container(
                                          width: double.infinity,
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
                                            itemCount: NotesViewModel.reasonOptions.length,
                                            separatorBuilder: (context, index) => Divider(
                                              height: 1,
                                              thickness: 1,
                                              color: AppColors.textMuted.withValues(alpha: 0.2),
                                            ),
                                            itemBuilder: (context, index) {
                                              final option = NotesViewModel.reasonOptions[index];
                                              final isSelected = option['value'] == _viewModel.selectedReason;
                                              return InkWell(
                                                onTap: () {
                                                  setState(() {
                                                    _isReasonDropdownOpen = false;
                                                    _viewModel.updateReason(option['value'] as String);
                                                  });
                                                },
                                                child: Container(
                                                  width: double.infinity,
                                                  padding: AppDimensions.padding10(context),
                                                  color: isSelected
                                                      ? AppColors.primaryBlue.withValues(alpha: 0.05)
                                                      : AppColors.white,
                                                  child: Row(
                                                    children: [
                                                      Icon(
                                                        option['icon'] as IconData,
                                                        size: 18,
                                                        color: isSelected
                                                            ? AppColors.primaryBlue
                                                            : AppColors.textBlack87,
                                                      ),
                                                      const SizedBox(width: 8),
                                                      Expanded(
                                                        child: Text(
                                                          option['value'] as String,
                                                          style: TextStyle(
                                                            fontSize: AppDimensions.fontSize14(context),
                                                            color: isSelected
                                                                ? AppColors.primaryBlue
                                                                : AppColors.textBlack87,
                                                            fontWeight: isSelected
                                                                ? FontWeight.w600
                                                                : FontWeight.normal,
                                                          ),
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
                                        ),
                                      ],
                                    ],
                                  ),
                                  const SizedBox(height: 10),
                                  // Interaction Type Radio Buttons
                                  Text(
                                    'Interaction Type',
                                    style: TextStyle(
                                      fontSize: AppDimensions.fontSize14(context),
                                      fontWeight: FontWeight.w500,
                                      color: AppColors.textBlack87,
                                    ),
                                  ),
                                  const SizedBox(height: 4),
                                  ConstrainedBox(
                                    constraints: BoxConstraints(
                                      maxHeight: 150,
                                    ),
                                    child: SingleChildScrollView(
                                      child: Column(
                                        children: [
                                          _buildRadioButton(
                                            'Phone Call',
                                            'phone',
                                            Icons.phone,
                                          ),
                                          _buildRadioButton(
                                            'Email',
                                            'email',
                                            Icons.email,
                                          ),
                                          _buildRadioButton(
                                            'Onsite (CSR)',
                                            'onsite_csr',
                                            Icons.location_on,
                                          ),
                                          _buildRadioButton(
                                            'Onsite (Owner)',
                                            'onsite_owner',
                                            Icons.location_on,
                                          ),
                                        ],
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ),
                          // Action Buttons at the bottom (fixed position)
                          Container(
                            padding: AppDimensions.padding10(context),
                            decoration: BoxDecoration(
                              border: Border(
                                top: BorderSide(
                                  color: AppColors.textMuted.withValues(alpha: 0.2),
                                  width: 1,
                                ),
                              ),
                            ),
                            child: Row(
                              children: [
                                // Summary button (gray, left side) - full width
                                Expanded(
                                  child: ElevatedButton.icon(
                                    onPressed: widget.onBack ?? () => Navigator.of(context).pop(),
                                    icon: const Icon(Icons.arrow_back, size: 18),
                                    label: const Text('Summary'),
                                    style: ElevatedButton.styleFrom(
                                      backgroundColor: AppColors.grey200,
                                      foregroundColor: AppColors.textBlack87,
                                      padding: EdgeInsets.symmetric(
                                        horizontal: AppDimensions.spaceMd(context),
                                        vertical: AppDimensions.spaceSm(context),
                                      ),
                                      shape: RoundedRectangleBorder(
                                        borderRadius: BorderRadius.circular(
                                          AppDimensions.radius4(context),
                                        ),
                                      ),
                                      elevation: 0,
                                    ),
                                  ),
                                ),
                                SizedBox(width: AppDimensions.spaceSm(context)),
                                // Add button (blue, right side) - full width
                                Expanded(
                                  child: ElevatedButton(
                                    onPressed: (_viewModel.isLoading || _notesController.text.trim().isEmpty)
                                        ? null
                                        : () async {
                                            await _viewModel.saveNotes();
                                            // Only show success message if there's no error
                                            if (_viewModel.errorMessage == null || _viewModel.errorMessage!.isEmpty) {
                                              ScaffoldMessenger.of(context).showSnackBar(
                                                SnackBar(
                                                  content: const Text('Note added successfully'),
                                                  backgroundColor: AppColors.primaryBlue,
                                                  duration: const Duration(seconds: 2),
                                                ),
                                              );
                                              // Clear form after save
                                              _notesController.clear();
                                              _viewModel.updateNotes('');
                                              
                                              // Note: Checkout confirmation is now shown when navigating away from notes screen
                                            }
                                          },
                                    style: ElevatedButton.styleFrom(
                                      backgroundColor: AppColors.primaryBlue,
                                      foregroundColor: AppColors.white,
                                      padding: EdgeInsets.symmetric(
                                        horizontal: AppDimensions.spaceMd(context),
                                        vertical: AppDimensions.spaceSm(context),
                                      ),
                                      shape: RoundedRectangleBorder(
                                        borderRadius: BorderRadius.circular(
                                          AppDimensions.radius4(context),
                                        ),
                                      ),
                                      elevation: 0,
                                    ),
                                    child: _viewModel.isLoading
                                        ? SizedBox(
                                            width: 20,
                                            height: 20,
                                            child: CircularProgressIndicator(
                                              strokeWidth: 2,
                                              valueColor: AlwaysStoppedAnimation<Color>(AppColors.white),
                                            ),
                                          )
                                        : const Text('Add'),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
            if (_viewModel.isLoading && !_viewModel.isInitialized)
              Positioned.fill(
                child: Container(
                  color: AppColors.black.withValues(alpha: 0.35),
                  child: const LoadingIndicator(message: 'Loading notes...'),
                ),
              ),
          ],
        );
      },
    );
  }

  Widget _buildPreviousNoteItem(PreviousNote note) {
    return Container(
      padding: AppDimensions.padding10(context),
      decoration: BoxDecoration(
        // Border (same for all notes, no red border)
        border: Border(
          bottom: BorderSide(
            color: AppColors.textMuted.withValues(alpha: 0.2),
            width: 1,
          ),
        ),
        // Background color for elevated notes
        color: note.isElevated
            ? const Color(0xFF50829F)
            : AppColors.transparent,
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Icon on the left
          Container(
            padding: const EdgeInsets.all(8),
            decoration: BoxDecoration(
              color: note.isElevated
                  ? AppColors.white.withValues(alpha: 0.2)
                  : AppColors.primaryBlue.withValues(alpha: 0.1),
              borderRadius: BorderRadius.circular(4),
            ),
            child: Icon(
              note.icon,
              size: 20,
              color: note.isElevated
                  ? AppColors.white
                  : AppColors.primaryBlue,
            ),
          ),
          const SizedBox(width: 12),
          // Content in the middle
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // User name (bold)
                Text(
                  note.user,
                  style: TextStyle(
                    fontSize: AppDimensions.fontSize14(context),
                    fontWeight: FontWeight.w600,
                    color: note.isElevated
                        ? AppColors.white
                        : AppColors.textBlack87,
                  ),
                ),
                // Reason/Role below name
                if (note.reason.isNotEmpty) ...[
                  const SizedBox(height: 4),
                  Text(
                    note.reason,
                    style: TextStyle(
                      fontSize: AppDimensions.fontSize12(context),
                      color: note.isElevated
                          ? AppColors.white
                          : AppColors.primaryBlue,
                      fontWeight: FontWeight.w500,
                    ),
                  ),
                ],
                const SizedBox(height: 8),
                // Note description (multi-line) - always show
                Text(
                  note.description.isNotEmpty ? note.description : '',
                  style: TextStyle(
                    fontSize: AppDimensions.fontSize13(context),
                    color: note.isElevated
                        ? AppColors.white
                        : AppColors.textBlack87,
                    height: 1.4,
                  ),
                  maxLines: null,
                  overflow: TextOverflow.visible,
                ),
              ],
            ),
          ),
          // Date and time on the RIGHT with separator
          const SizedBox(width: 12),
          Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (note.date.isNotEmpty) ...[
                Text(
                  note.date,
                  style: TextStyle(
                    fontSize: AppDimensions.fontSize12(context),
                    color: note.isElevated
                        ? AppColors.white
                        : AppColors.textMuted,
                  ),
                ),
                if (note.time.isNotEmpty) ...[
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 6),
                    child: Container(
                      width: 1,
                      height: 12,
                      color: note.isElevated
                          ? AppColors.white.withValues(alpha: 0.5)
                          : AppColors.textMuted.withValues(alpha: 0.5),
                    ),
                  ),
                  Text(
                    note.time,
                    style: TextStyle(
                      fontSize: AppDimensions.fontSize12(context),
                      color: note.isElevated
                          ? AppColors.white
                          : AppColors.textMuted,
                    ),
                  ),
                ],
              ] else if (note.time.isNotEmpty)
                Text(
                  note.time,
                  style: TextStyle(
                    fontSize: AppDimensions.fontSize12(context),
                    color: note.isElevated
                        ? AppColors.white
                        : AppColors.textMuted,
                  ),
                ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildRadioButton(String label, String value, IconData icon) {
    final isSelected = _viewModel.selectedInteractionType == value;
    return InkWell(
      onTap: () {
        _viewModel.updateInteractionType(value);
      },
      borderRadius: BorderRadius.circular(AppDimensions.radius4(context)),
      child: Container(
        margin: const EdgeInsets.only(bottom: 6),
        padding: EdgeInsets.symmetric(
          horizontal: AppDimensions.spaceSm(context),
          vertical: AppDimensions.spaceXs(context),
        ),
        decoration: BoxDecoration(
          border: Border.all(
            color: isSelected
                ? AppColors.primaryBlue
                : AppColors.textMuted.withValues(alpha: 0.3),
            width: isSelected ? 2 : 1,
          ),
          borderRadius: BorderRadius.circular(
            AppDimensions.radius4(context),
          ),
          color: isSelected
              ? AppColors.primaryBlue.withValues(alpha: 0.05)
              : AppColors.white,
        ),
        child: Row(
          children: [
            Icon(
              isSelected ? Icons.radio_button_checked : Icons.radio_button_unchecked,
              color: isSelected ? AppColors.primaryBlue : AppColors.textMuted,
              size: 20,
            ),
            const SizedBox(width: 8),
            Icon(
              icon,
              size: 18,
              color: isSelected ? AppColors.primaryBlue : AppColors.textMuted,
            ),
            const SizedBox(width: 8),
            Text(
              label,
              style: TextStyle(
                fontSize: AppDimensions.fontSize14(context),
                color: isSelected ? AppColors.primaryBlue : AppColors.textBlack87,
                fontWeight: isSelected ? FontWeight.w600 : FontWeight.normal,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
