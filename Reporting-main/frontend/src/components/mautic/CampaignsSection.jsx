// /**
//  * Campaigns Section Component
//  * 
//  * Displays actual Mautic campaigns (marketing campaign containers)
//  * Not to be confused with individual email templates
//  */

// import React, { useState, useEffect } from 'react';
// import { Target, Calendar, ChevronLeft, ChevronRight ,Users,Mail,
//   Eye,
//   MousePointerClick,
//   UserX} from 'lucide-react';
// import { useCampaigns,useEmails } from '../../hooks/mautic';
// import { formatDate, formatNumber, formatPercentage} from '../../utils/mautic';

// export default function CampaignsSection({ clientId, refreshKey, accessibleClientIds }) {
//     const [page, setPage] = useState(1);
//     const [limit] = useState(20);

//     const { emails,campaigns, pagination, loading, error, refetch } = useCampaigns({
//         clientId: clientId,
//         page,
//         limit,
//         clientIds: !clientId && accessibleClientIds?.length > 0 ? accessibleClientIds : undefined,
//     });

//     // Reset page when client changes
//     useEffect(() => {
//         setPage(1);
//     }, [clientId]);

//     // Refetch when a global refresh is requested (e.g., after sync)
//     useEffect(() => {
//         if (refreshKey) refetch();
//         // eslint-disable-next-line react-hooks/exhaustive-deps
//     }, [refreshKey]);

//     if (loading) {
//         return (
//             <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
//                 <div className="flex items-center justify-center">
//                     <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
//                     <span className="ml-3 text-gray-600">Loading campaigns...</span>
//                 </div>
//             </div>
//         );
//     }

//     if (error) {
//         return (
//             <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
//                 <div className="text-center text-red-600">
//                     <p className="font-medium">Error loading campaigns</p>
//                     <p className="text-sm mt-1">{error}</p>
//                     <button
//                         onClick={refetch}
//                         className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
//                     >
//                         Retry
//                     </button>
//                 </div>
//             </div>
//         );
//     }

//     return (
//         <div className="space-y-4">
//             {/* Header */}
//             <div className="flex items-center justify-between">
//                 <div>
//                     <h3 className="text-lg font-semibold text-gray-900">
//                         Marketing Campaigns
//                     </h3>
//                     <p className="text-sm text-gray-500 mt-1">
//                         {pagination?.total || 0} total campaigns
//                     </p>
//                 </div>
//             </div>

//             {/* Table */}
//             <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
//                 <div className="overflow-x-auto">
//                     <table className="min-w-full divide-y divide-gray-200">
//                         <thead className="bg-gray-50">
//                             <tr>
//                                 <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
//                                     ID
//                                 </th>
//                                 <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
//                                     Campaign Name
//                                 </th>
//                                 <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
//                                     Client
//                                 </th>
//                                 <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
//                                     Category
//                                 </th>
//                                 <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
//                                     Status
//                                 </th>
//                                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
//                                     Unique Click
//                                 </th>
//                                 <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
//                                     Created
//                                 </th>
//                             </tr>
//                         </thead>
//                         <tbody className="bg-white divide-y divide-gray-200">
//                             {campaigns && campaigns.length > 0 ? (
//                                 campaigns.map((campaign) => (
//                                     <tr key={campaign.id} className="hover:bg-gray-50">
//                                         <td className="px-6 py-4 whitespace-nowrap">
//                                             <div className="text-sm font-mono text-gray-900">
//                                                 {campaign.mauticCampaignId}
//                                             </div>
//                                         </td>
//                                         <td className="px-6 py-4">
//                                             <div>
//                                                 <div className="text-sm font-medium text-gray-900">
//                                                     {campaign.name}
//                                                 </div>
//                                                 {campaign.description && (
//                                                     <div className="text-xs text-gray-500 mt-1 max-w-md truncate">
//                                                         {campaign.description}
//                                                     </div>
//                                                 )}
//                                             </div>
//                                         </td>
//                                         <td className="px-6 py-4 whitespace-nowrap">
//                                             <div className="text-sm text-gray-900">{campaign.client?.name || 'N/A'}</div>
//                                         </td>
//                                         <td className="px-6 py-4 whitespace-nowrap">
//                                             <div className="text-sm text-gray-600">
//                                                 {campaign.category || 'Uncategorized'}
//                                             </div>
//                                         </td>
//                                         <td className="px-6 py-4 whitespace-nowrap">
//                                             {campaign.isPublished ? (
//                                                 <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
//                                                     Published
//                                                 </span>
//                                             ) : (
//                                                 <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
//                                                     Draft
//                                                 </span>
//                                             )}
//                                         </td>
//                                         <td className="px-6 py-4 whitespace-nowrap">
//                                             <div className="flex items-center text-sm text-gray-600">
//                                                 <Calendar className="w-4 h-4 mr-1" />
//                                                 {formatDate(campaign.dateAdded)}
//                                             </div>
//                                             {campaign.createdBy && (
//                                                 <div className="text-xs text-gray-500 mt-1">
//                                                     by {campaign.createdBy}
//                                                 </div>
//                                             )}
//                                         </td>
//                                     </tr>
//                                 ))
//                             ) : (
//                                 <tr>
//                                     <td colSpan="6" className="px-6 py-12 text-center">
//                                         <Target className="w-12 h-12 text-gray-300 mx-auto mb-3" />
//                                         <p className="text-gray-500 font-medium">No campaigns found</p>
//                                         <p className="text-sm text-gray-400 mt-1">
//                                             Campaigns will appear here after syncing
//                                         </p>
//                                     </td>
//                                 </tr>
//                             )}
//                         </tbody>
//                     </table>
//                 </div>

//                 {/* Pagination */}
//                 {pagination && pagination.totalPages > 1 && (
//                     <div className="bg-gray-50 px-6 py-4 border-t border-gray-200">
//                         <div className="flex items-center justify-between">
//                             <div className="text-sm text-gray-600">
//                                 Showing {((pagination.page - 1) * pagination.limit) + 1} to{' '}
//                                 {Math.min(pagination.page * pagination.limit, pagination.total)} of{' '}
//                                 {pagination.total} campaigns
//                             </div>

//                             <div className="flex items-center gap-2">
//                                 <button
//                                     onClick={() => setPage(p => Math.max(1, p - 1))}
//                                     disabled={pagination.page === 1}
//                                     className="inline-flex items-center gap-1 px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
//                                 >
//                                     <ChevronLeft className="w-4 h-4" />
//                                     Previous
//                                 </button>

//                                 <span className="text-sm text-gray-600">
//                                     Page {pagination.page} of {pagination.totalPages}
//                                 </span>

//                                 <button
//                                     onClick={() => setPage(p => Math.min(pagination.totalPages, p + 1))}
//                                     disabled={pagination.page === pagination.totalPages}
//                                     className="inline-flex items-center gap-1 px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
//                                 >
//                                     Next
//                                     <ChevronRight className="w-4 h-4" />
//                                 </button>
//                             </div>
//                         </div>
//                     </div>
//                 )}
//             </div>
//         </div>
//     );
// }
/**
 * Campaigns Section Component
 * 
 * Full list of email campaigns with pagination and stats
 */

import { useState, useEffect } from 'react';
import {
  Mail,
  Eye,
  MousePointerClick,
  UserX,
  ChevronLeft,
  ChevronRight,
  Users
} from 'lucide-react';
import { useEmails } from '../../hooks/mautic';
import { formatNumber, formatPercentage } from '../../utils/mautic';

export default function CampaignsSection({ clientId, refreshKey }) {
  const [page, setPage] = useState(1);
  const [limit] = useState(20);

  const { emails, pagination, loading, error, refetch } = useEmails({
    clientId: clientId || undefined,
    page,
    limit
  });

  useEffect(() => {
    setPage(1);
  }, [clientId]);

  useEffect(() => {
    if (refreshKey) refetch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey]);

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center">
        Loading campaigns...
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center text-red-600">
        {error}
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Campaign Name</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Client</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Sent</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Open Rate</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Click Rate</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Unique Clicks</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Unsubscribe</th>
            </tr>
          </thead>

          <tbody className="bg-white divide-y divide-gray-200">
            {emails && emails.length > 0 ? (
              emails.map(email => (
                <tr key={email.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">
                    {email.name}
                  </td>

                  <td className="px-6 py-4 text-sm text-gray-900">
                    {email.client?.name || 'N/A'}
                  </td>

                  <td className="px-6 py-4">
                    {email.isPublished ? (
                      <span className="px-2 py-0.5 rounded-full text-xs bg-green-100 text-green-800">
                        Published
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-xs bg-gray-100 text-gray-800">
                        Draft
                      </span>
                    )}
                  </td>

                  <td className="px-6 py-4 text-right text-sm">
                    {formatNumber(email.sentCount)}
                  </td>

                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end items-center gap-1">
                      <Eye size={14} />
                      {formatPercentage(email.readRate)}
                    </div>
                    <div className="text-xs text-gray-500">
                      {formatNumber(email.readCount)} opens
                    </div>
                  </td>

                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end items-center gap-1">
                      <MousePointerClick size={14} />
                      {formatPercentage(email.clickRate)}
                    </div>
                    <div className="text-xs text-gray-500">
                      {formatNumber(email.clickedCount)} clicks
                    </div>
                  </td>

                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end items-center gap-1">
                      <Users size={14} className="text-purple-500" />
                      {formatPercentage(email.uniqueClickRate)}
                    </div>
                    <div className="text-xs text-gray-500">
                      {formatNumber(email.uniqueClickedCount)} unique visitors
                    </div>
                  </td>

                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end items-center gap-1">
                      <UserX size={14} className="text-red-500" />
                      {formatPercentage(email.unsubscribeRate)}
                    </div>
                    <div className="text-xs text-gray-500">
                      {formatNumber(email.unsubscribed)} unsubs
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="8" className="px-6 py-8 text-center text-gray-500">
                  No campaigns found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {pagination && pagination.totalPages > 1 && (
        <div className="px-6 py-4 border-t flex justify-between items-center text-sm">
          <span>
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <div className="flex gap-2">
            <button onClick={() => setPage(page - 1)} disabled={page === 1}>
              <ChevronLeft size={16} />
            </button>
            <button onClick={() => setPage(page + 1)} disabled={page === pagination.totalPages}>
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
