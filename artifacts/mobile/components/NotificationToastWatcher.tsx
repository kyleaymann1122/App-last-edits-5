import { useEffect, useRef } from 'react';
import { useApp } from '@/context/AppContext';
import { useToast } from '@/context/ToastContext';

const JOB_STAGE_MSGS: Record<string, { title: string; icon: string; type: 'success' | 'info' }> = {
  on_the_way: { title: 'الفني في الطريق إليك', icon: '🚗', type: 'info' },
  arrived:    { title: 'وصل الفني موقعك',      icon: '📍', type: 'info' },
  started:    { title: 'بدأ الفني الشغل',       icon: '🔧', type: 'info' },
  review:     { title: 'انتهى الفني — راجع وأكد', icon: '✅', type: 'info' },
  done:       { title: 'تم الإنجاز بنجاح! 🎉',  icon: '🎉', type: 'success' },
};

export function NotificationToastWatcher() {
  const { user, offers, requests, workers } = useApp();
  const { showToast } = useToast();

  const seenOfferStatus = useRef<Record<string, string>>({});
  const seenReqState   = useRef<Record<string, string>>({});
  const offersReady    = useRef(false);
  const requestsReady  = useRef(false);

  useEffect(() => {
    if (!offersReady.current) {
      offers.forEach(o => { seenOfferStatus.current[o.id] = o.status; });
      offersReady.current = true;
      return;
    }
    if (!user) return;

    const isCustomer = user.role === 'customer';
    const myWorker   = isCustomer ? null : workers.find(w => w.userId === user.id);

    offers.forEach(offer => {
      const prev = seenOfferStatus.current[offer.id];

      if (isCustomer && prev === undefined) {
        const req = requests.find(r => r.id === offer.requestId && r.customerId === user.id);
        if (req) {
          showToast('عرض سعر جديد 💰', {
            subtitle: `${offer.price} جنيه على طلب ${req.serviceName}`,
            icon: '💰',
            type: 'success',
          });
        }
      }

      if (myWorker && offer.workerId === myWorker.id) {
        if (prev !== undefined && prev !== offer.status) {
          if (offer.status === 'accepted') {
            showToast('قبل العميل عرضك 🎉', {
              subtitle: `${offer.price} جنيه — ابدأ التنسيق`,
              icon: '🎉',
              type: 'success',
            });
          } else if (offer.status === 'rejected') {
            showToast('لم يقبل العميل عرضك', {
              subtitle: 'يمكنك تعديل السعر وإعادة الإرسال',
              icon: '📋',
              type: 'warning',
            });
          }
        }
      }

      seenOfferStatus.current[offer.id] = offer.status;
    });
  }, [offers]);

  useEffect(() => {
    if (!requestsReady.current) {
      requests.forEach(r => {
        seenReqState.current[r.id] = `${r.status}|${r.jobStage ?? ''}`;
      });
      requestsReady.current = true;
      return;
    }
    if (!user || user.role !== 'customer') return;

    requests.forEach(req => {
      if (req.customerId !== user.id) return;
      const newVal = `${req.status}|${req.jobStage ?? ''}`;
      const prev   = seenReqState.current[req.id];

      if (prev !== undefined && prev !== newVal && req.jobStage) {
        const m = JOB_STAGE_MSGS[req.jobStage];
        if (m) {
          showToast(m.title, {
            subtitle: req.serviceName,
            icon: m.icon,
            type: m.type,
          });
        }
      }

      if (prev !== undefined && prev !== newVal && req.status === 'inprogress' && !req.jobStage) {
        showToast('تم توظيف الفني ✅', {
          subtitle: req.serviceName,
          icon: '🔑',
          type: 'success',
        });
      }

      seenReqState.current[req.id] = newVal;
    });
  }, [requests]);

  return null;
}
