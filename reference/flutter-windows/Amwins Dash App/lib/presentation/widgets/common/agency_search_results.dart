import 'package:dash/core/constants/app_colors.dart';
import 'package:dash/core/themes/app_dimensions.dart';
import 'package:flutter/material.dart';
import '../../models/agent_search_item.dart';

class AgencySearchResults extends StatelessWidget {
  final List<AgentSearchItem> agencies;
  final bool isLoading;
  final String loadingMessage;
  final Function(AgentSearchItem)? onAgentTap;

  const AgencySearchResults({
    super.key,
    required this.agencies,
    this.isLoading = false,
    this.loadingMessage = 'Searching for Producer...',
    this.onAgentTap,
  });

  @override
  Widget build(BuildContext context) {
    return ConstrainedBox(
      constraints: BoxConstraints(
        maxHeight: MediaQuery.of(context).size.height * 0.6,
      ),
      child: Container(
        decoration: BoxDecoration(
          color: AppColors.white,
          borderRadius: BorderRadius.circular(AppDimensions.radius12(context)),
          boxShadow: [
            BoxShadow(
              color: AppColors.black.withValues(alpha: 0.1),
              blurRadius: 10,
              offset: const Offset(0, 4),
            ),
          ],
        ),
        child: isLoading
            ? Padding(
                padding: AppDimensions.padding16(context),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const SizedBox(
                      height: 28,
                      width: 28,
                      child: CircularProgressIndicator(strokeWidth: 3),
                    ),
                    const SizedBox(height: 12),
                    Text(
                      loadingMessage,
                      style: TextStyle(
                        fontSize: AppDimensions.fontSize12(context),
                        color: AppColors.grey600,
                      ),
                    ),
                  ],
                ),
              )
            : ListView.separated(
                padding: EdgeInsets.zero,
                shrinkWrap: true,
                itemCount: agencies.length,
                separatorBuilder: (_, _) => Divider(
                  height: 1,
                  color: AppColors.grey200,
                ),
                itemBuilder: (context, index) {
                  return _AgencyTile(
                    agency: agencies[index],
                    onTap: onAgentTap != null
                        ? () => onAgentTap!(agencies[index])
                        : null,
                  );
                },
              ),
      ),
    );
  }
}

class _AgencyTile extends StatelessWidget {
  final AgentSearchItem agency;
  final VoidCallback? onTap;

  const _AgencyTile({
    required this.agency,
    this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      hoverColor: Colors.grey[100],
      child: Padding(
        padding: AppDimensions.paddingH16V12(context),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(
                    agency.name,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      fontSize: AppDimensions.fontSize14(context),
                      fontWeight: FontWeight.w600,
                      color: AppColors.primaryBlue,
                    ),
                  ),
                ),
                const SizedBox(width: 12),
                Text(
                  agency.code,
                  style: TextStyle(
                    fontSize: AppDimensions.fontSize12(context),
                    fontWeight: FontWeight.w500,
                    color: AppColors.grey600,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 4),
            Row(
              children: [
                Expanded(
                  child: Text(
                    agency.address,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      fontSize: AppDimensions.fontSize12(context),
                      color: AppColors.grey600,
                    ),
                  ),
                ),
                const SizedBox(width: 12),
                Text(
                  '${agency.city}, ${agency.state}',
                  style: TextStyle(
                    fontSize: AppDimensions.fontSize12(context),
                    color: AppColors.grey600,
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

