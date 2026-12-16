import 'package:dash/core/constants/app_colors.dart';
import 'package:dash/core/constants/app_strings.dart';
import 'package:dash/core/themes/app_dimensions.dart';
import 'package:flutter/material.dart';
import 'common/dashboard_card.dart';

class AgentListCard extends StatelessWidget {
  final String title;
  final IconData icon;
  final List<AgentItem> agents;
  final VoidCallback? onChevronTap;
  final VoidCallback? onRefreshTap;
  final GlobalKey? chevronKey;
  final Function(AgentItem)? onAgentTap;
  final bool isLoading;

  const AgentListCard({
    super.key,
    required this.title,
    required this.icon,
    required this.agents,
    this.onChevronTap,
    this.onRefreshTap,
    this.chevronKey,
    this.onAgentTap,
    this.isLoading = false,
  });

  @override
  Widget build(BuildContext context) {
    return DashboardCard(
      padding: EdgeInsets.zero,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // HEADER
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
            decoration: const BoxDecoration(
              color: AppColors.agentCardHeaderBackground,
              borderRadius: BorderRadius.vertical(top: Radius.circular(12)),
            ),
            child: Row(
              children: [
                Icon(icon, color: AppColors.agentCardHeaderIcon, size: 18),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    title,
                    style: const TextStyle(
                      color: AppColors.agentCardHeaderText,
                      fontSize: 13,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
                if (onRefreshTap != null) ...[
                  GestureDetector(
                    onTap: onRefreshTap,
                    child: Container(
                      margin: const EdgeInsets.only(right: 8),
                      padding: const EdgeInsets.all(3),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: Icon(
                        Icons.refresh_outlined,
                        color: AppColors.accentIconBlue,
                        size: 18,
                      ),
                    ),
                  ),
                ],
                if (onChevronTap != null)
                  GestureDetector(
                    onTap: onChevronTap,
                    child: Container(
                      key: chevronKey,
                      padding: const EdgeInsets.all(4),
                      child: const Icon(
                        Icons.chevron_right,
                        color: AppColors.agentCardHeaderIcon,
                        size: 20,
                      ),
                    ),
                  ),
              ],
            ),
          ),

          // LIST
          Expanded(
            child: isLoading && title == AppStrings.agentsNearMe
                ? Center(
                    child: Padding(
                      padding: const EdgeInsets.all(24.0),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          const CircularProgressIndicator(),
                          const SizedBox(height: 16),
                          Text(
                            'Please wait, fetching agents...',
                            style: TextStyle(
                              fontSize: AppDimensions.fontSize14(context),
                              color: AppColors.agentCardLocationText,
                              fontWeight: FontWeight.w500,
                            ),
                            textAlign: TextAlign.center,
                          ),
                        ],
                      ),
                    ),
                  )
                : agents.isEmpty
                    ? Center(
                        child: Padding(
                          padding: const EdgeInsets.all(24.0),
                          child: Column(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              Icon(
                                Icons.inbox_outlined,
                                size: 48,
                                color: AppColors.agentCardLocationText.withOpacity(0.5),
                              ),
                              const SizedBox(height: 12),
                              Text(
                                title == AppStrings.agentsNearMe
                                    ? 'No Agents found nearby'
                                    : title == AppStrings.recentlyViewed
                                        ? 'No recently viewed agents'
                                        : 'No agents found',
                                style: TextStyle(
                                  fontSize: AppDimensions.fontSize14(context),
                                  color: AppColors.agentCardLocationText,
                                  fontWeight: FontWeight.w500,
                                ),
                                textAlign: TextAlign.center,
                              ),
                            ],
                          ),
                        ),
                      )
                    : ListView.separated(
                        itemCount: agents.length,
                        separatorBuilder: (_, __) =>
                            Divider(height: 1, color: AppColors.agentCardDivider),
                        itemBuilder: (context, index) {
                          return _AgentTile(
                            agent: agents[index],
                            onTap: onAgentTap != null
                                ? () => onAgentTap!(agents[index])
                                : null,
                          );
                        },
                      ),
          ),
        ],
      ),
    );
  }
}

class _AgentTile extends StatelessWidget {
  final AgentItem agent;
  final VoidCallback? onTap;

  const _AgentTile({required this.agent, this.onTap});

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      splashColor: Colors.blue.withOpacity(0.1),
      highlightColor: Colors.blue.withOpacity(0.05),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
        child: Row(
        children: [
          // STATUS DOT
          Container(
            width: 8,
            height: 8,
            decoration: BoxDecoration(
              color: agent.statusColor ?? AppColors.agentStatusActive,
              shape: BoxShape.circle,
            ),
          ),
          SizedBox(width: AppDimensions.width12(context)),

          // NAME + LOCATION
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  agent.name,
                  style: TextStyle(
                    fontSize: AppDimensions.fontSize13(context),
                    fontWeight: FontWeight.w600,
                    color: AppColors.agentCardNameText,
                  ),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
                const SizedBox(height: 4),
                Text(
                  agent.location,
                  style: const TextStyle(
                    fontSize: 11,
                    color: AppColors.agentCardLocationText,
                  ),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              ],
            ),
          ),

          // ID
          Text(
            agent.id,
            style: const TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w500,
              color: AppColors.agentCardIdText,
            ),
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
          ),
        ],
      ),
      ),
    );
  }
}

class AgentItem {
  final String name;
  final String location;
  final String id;
  final Color? statusColor;

  AgentItem({
    required this.name,
    required this.location,
    required this.id,
    this.statusColor,
  });
}
