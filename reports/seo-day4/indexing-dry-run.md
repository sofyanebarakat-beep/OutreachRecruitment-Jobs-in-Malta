# Indexing API — dry run (Day 4 / 4.1), 2026-12-23

Nothing has been sent. Send only after the branch is deployed and the owner approves.

| Group | URLs | Live state today | State after deploy | Notification |
|---|---|---|---|---|
| Closed jobs in the registry that were still eligible | 43 | HTTP 200, indexable, JobPosting with no past validThrough | HTTP 200, "Position Closed", validThrough in the past | URL_UPDATED |
| Closed pages not in the registry (housekeeper-4, storekeeper, shop-assistant-apply) | 3 | HTTP 200, indexable, still eligible | HTTP 200, closed, validThrough in the past | URL_UPDATED |
| Active pages rebuilt in Day 4 (customer-experience-assistant, application-developer-drupal) | 2 | HTTP 200 | HTTP 200, corrected JobPosting | URL_UPDATED |
| **Required total** | **48** | | | **48 × URL_UPDATED, 0 × URL_DELETED** |
| Optional: salary corrected (client-accountant, assistance-operations-coordinator) | 2 | HTTP 200 | HTTP 200 | URL_UPDATED |
| Optional: datePosted corrected to the careers-page date | 9 | HTTP 200 | HTTP 200 | URL_UPDATED |

URL_DELETED is not used: every page keeps answering HTTP 200 without noindex, and Google
honours URL_DELETED only for 404/410 or noindex pages. An expired validThrough on a page Google
recrawls is the documented way to remove a closed job from Google for Jobs.

Quota: 200 publish requests per day. 48 (+11 optional) fits in one day.

```
python3 tools/google_indexing_api.py update --urls reports/seo-day4/indexing-urls-required.txt --dry-run
python3 tools/google_indexing_api.py update --urls reports/seo-day4/indexing-urls-optional.txt --dry-run
# live (after deploy + approval): same commands without --dry-run
```
