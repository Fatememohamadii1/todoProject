from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from .models import Task
import json
from django.shortcuts import render

@csrf_exempt
def index(request):
    return render(request, 'tasks/index.html')

@csrf_exempt
def tasks_handler(request):
    if request.method == 'GET':
        tasks = Task.objects.all().order_by('-created_at')
        data = [{
            "id": task.id,
            "title": task.title,
            "description": task.description,
            "is_done": task.is_done,
            "created_at": task.created_at.strftime("%Y-%m-%d %H:%M:%S")
        } for task in tasks]
        return JsonResponse(data, safe=False)

    elif request.method == 'POST':
        try:
            data = json.loads(request.body)
            if not data.get('title'):
                return JsonResponse({"error": "عنوان نمی‌تواند خالی باشد"}, status=400)
            task = Task.objects.create(
                title=data['title'],
                description=data.get('description', '')
            )
            return JsonResponse({
                "id": task.id,
                "title": task.title,
                "description": task.description,
                "is_done": task.is_done,
                "created_at": task.created_at.strftime("%Y-%m-%d %H:%M:%S")
            }, status=201)
        except Exception as e:
            return JsonResponse({"error": str(e)}, status=400)

    else:
        return JsonResponse({"error": "متد پشتیبانی نمی‌شود"}, status=405)


@csrf_exempt
def task_detail(request, task_id):
    try:
        task = Task.objects.get(pk=task_id)
    except Task.DoesNotExist:
        return JsonResponse({"error": "Task not found"}, status=404)

    if request.method == 'PUT':
        data = json.loads(request.body)
        if 'title' in data:
            task.title = data['title']
        if 'description' in data:
            task.description = data['description']
        if 'is_done' in data:
            task.is_done = data['is_done']
        task.save()
        return JsonResponse({
            "id": task.id,
            "title": task.title,
            "description": task.description,
            "is_done": task.is_done,
            "created_at": task.created_at.strftime("%Y-%m-%d %H:%M:%S")
        })

    elif request.method == 'DELETE':
        task.delete()
        return JsonResponse({"status": "success", "message": "Task deleted"}, status=200)

    else:
        return JsonResponse({"error": "Method not allowed"}, status=405)
